import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportTracker } from '../electron/exportTracker';
import { UpdateService, type UpdateServiceDeps } from '../electron/updater/service';
import type { UpdateState } from '../electron/updater/types';
import { makeSigner, manifestOf } from './signing';

const signer = makeSigner();
const tick = () => new Promise((resolve) => setTimeout(resolve));

/** A service whose every step writes its name in `log`. */
function setUp(change: Partial<UpdateServiceDeps> = {}) {
    const log: string[] = [];
    const states: UpdateState[] = [];
    const exports = new ExportTracker();
    const manifest = manifestOf('1.3.0', 'good==');
    const step = <T>(name: string, value: T) => vi.fn(async () => {
        log.push(name);
        return value;
    });
    const deps: UpdateServiceDeps = {
        currentVersion: '1.2.0',
        canInstall: true,
        publicKey: signer.publicKey,
        findLatestVersion: async () => '1.3.0',
        feedUrlFor: (version) => `https://example.test/v${version}`,
        readSignedManifest: step('read signature', { manifest, signature: signer.sign(manifest) }),
        exports,
        findBlocker: async () => null,
        saveWork: step('save design', undefined),
        quitThen: (action) => {
            log.push('quit');
            action();
        },
        publish: (state) => states.push(state),
        backend: {
            setFeedURL: (url) => log.push(`feed ${url}`),
            checkForUpdates: step('check feed', '1.3.0'),
            downloadUpdate: vi.fn(async (onProgress) => {
                log.push('download');
                onProgress(41.7);
                return 'good==';
            }),
            startInstallerAfterExit: (version) => log.push(`install ${version}`),
        },
        ...change,
    };
    const service = new UpdateService(deps);
    exports.onChange(() => service.exportChanged());
    return { service, deps, log, states, exports };
}

describe('UpdateService', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    it('offers a newer version without downloading it', async () => {
        const { service, log } = setUp();
        await service.check();
        expect(service.getState()).toMatchObject({ status: 'available', latestVersion: '1.3.0' });
        expect(log).toEqual([]);
    });

    it('stays idle when there is nothing newer', async () => {
        const { service } = setUp({ findLatestVersion: async () => '1.2.0' });
        await service.check();
        expect(service.getState()).toMatchObject({ status: 'idle', latestVersion: null });
    });

    it('checks the signature, downloads, saves the design, quits, then installs', async () => {
        const { service, log, states } = setUp();
        await service.check();
        await service.install();
        expect(log).toEqual([
            'read signature', 'feed https://example.test/v1.3.0', 'check feed', 'download', 'save design', 'quit', 'install 1.3.0',
        ]);
        expect(states.map((s) => `${s.status} ${s.percent}`)).toEqual([
            'available 0', 'downloading 0', 'downloading 41', 'restarting 41',
        ]);
    });

    it('downloads nothing when the release is signed with another key', async () => {
        const manifest = manifestOf('1.3.0', 'good==');
        const { service, log, deps } = setUp({
            readSignedManifest: async () => ({ manifest, signature: makeSigner().sign(manifest) }),
        });
        await service.check();
        await service.install();
        expect(service.getState()).toMatchObject({ status: 'failed', reason: expect.stringContaining('not signed') });
        expect(deps.backend.downloadUpdate).not.toHaveBeenCalled();
        expect(log).toEqual([]);
    });

    it('refuses an older signed release replayed under a newer number', async () => {
        const old = manifestOf('1.2.5', 'good==');
        const { service, log } = setUp({ readSignedManifest: async () => ({ manifest: old, signature: signer.sign(old) }) });
        await service.check();
        await service.install();
        expect(service.getState().reason).toContain('different version');
        expect(log).toEqual([]);
    });

    it('installs nothing when the downloaded file is not the signed one', async () => {
        const { service, log, deps } = setUp();
        vi.mocked(deps.backend.downloadUpdate).mockResolvedValue('swapped==');
        await service.check();
        await service.install();
        expect(service.getState()).toMatchObject({ status: 'failed', reason: expect.stringContaining('does not match') });
        expect(log).not.toContain('quit');
    });

    it('reports a broken download in plain words and lets the user try again', async () => {
        const { service, log, deps } = setUp();
        vi.mocked(deps.backend.downloadUpdate).mockRejectedValueOnce(new Error('net::ERR_CONNECTION_RESET'));
        await service.check();
        await service.install();
        expect(service.getState()).toMatchObject({ status: 'failed', reason: expect.stringContaining('Check your connection') });
        await service.install();
        expect(log.at(-1)).toBe('install 1.3.0');
    });

    it('does not start while an export is running', async () => {
        const { service, log, exports } = setUp();
        await service.check();
        exports.begin('ffmpeg');
        await service.install();
        expect(service.getState()).toMatchObject({ status: 'available', exportRunning: true });
        expect(log).toEqual([]);
    });

    it('waits for an export that started during the download', async () => {
        const { service, log, exports, deps } = setUp();
        vi.mocked(deps.backend.downloadUpdate).mockImplementation(async () => {
            exports.begin('ffmpeg');
            return 'good==';
        });
        await service.check();
        const done = service.install();
        await tick();
        expect(service.getState().status).toBe('waiting-for-export');
        expect(log).not.toContain('quit');
        exports.end('ffmpeg');
        await done;
        expect(log.at(-1)).toBe('install 1.3.0');
    });

    it('stays open when the design cannot be saved', async () => {
        const { service, log } = setUp({ saveWork: async () => { throw new Error('disk full'); } });
        await service.check();
        await service.install();
        expect(service.getState().status).toBe('failed');
        expect(log).not.toContain('quit');
    });

    it('ignores a second click, and a click in a copy that cannot install', async () => {
        const first = setUp();
        await first.service.check();
        await Promise.all([first.service.install(), first.service.install()]);
        expect(first.log.filter((entry) => entry === 'download')).toHaveLength(1);

        const unpacked = setUp({ canInstall: false });
        await unpacked.service.check();
        await unpacked.service.install();
        expect(unpacked.log).toEqual([]);
    });
});
