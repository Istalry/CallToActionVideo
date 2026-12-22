import { app, ipcMain, net, shell, type BrowserWindow } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { ExportTracker } from '../exportTracker.js';
import { createBackend } from './backend.js';
import { FEED_SWITCH, isAnotherCopyRunning, isInstalledCopy, parseTestFeed } from './environment.js';
import { UpdateError } from './errors.js';
import { UpdateService, type UpdateBackend } from './service.js';

const REPOSITORY = 'Istalry/CallToActionVideo';
const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 20_000;
const SAVE_TIMEOUT_MS = 15_000;

const NO_BACKEND: UpdateBackend = {
    setFeedURL: () => { throw new Error('This copy cannot install updates'); },
    checkForUpdates: async () => null,
    downloadUpdate: async () => { throw new Error('This copy cannot install updates'); },
    startInstallerAfterExit: () => { throw new Error('This copy cannot install updates'); },
};

async function download(url: string): Promise<Buffer> {
    const response = await net.fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
}

/** Connects the update service to the window. Call it once, when the app is ready. */
export function startUpdater(getWindow: () => BrowserWindow | null, exports: ExportTracker): UpdateService {
    const testFeed = parseTestFeed(process.argv);
    const exePath = app.getPath('exe');
    const canInstall = app.isPackaged && process.platform === 'win32' && isInstalledCopy(exePath);
    const sessionFile = path.join(app.getPath('userData'), 'design-before-update.json');
    let installAfterQuit: (() => void) | null = null;
    let onDesignSaved: (() => void) | null = null;

    const service = new UpdateService({
        currentVersion: app.getVersion(),
        canInstall,
        backend: canInstall ? createBackend(testFeed ? [`${FEED_SWITCH}${testFeed}`] : []) : NO_BACKEND,
        findLatestVersion: async () => {
            if (testFeed) {
                const manifest = (await download(`${testFeed}/latest.yml`)).toString('utf8');
                return /^version:\s*(\S+)/m.exec(manifest)?.[1] ?? null;
            }
            const release = JSON.parse(
                (await download(`https://api.github.com/repos/${REPOSITORY}/releases/latest`)).toString('utf8'),
            ) as { tag_name?: string };
            return release.tag_name?.replace(/^v/, '') ?? null;
        },
        // One release's own folder, not "the newest": the user installs the version the banner named.
        feedUrlFor: (version) => testFeed ?? `https://github.com/${REPOSITORY}/releases/download/v${version}`,
        readSignedManifest: async (feedUrl) => {
            const [manifest, signature] = await Promise.all([
                download(`${feedUrl}/latest.yml`),
                download(`${feedUrl}/latest.yml.sig`),
            ]);
            return { manifest, signature: signature.toString('utf8') };
        },
        exports,
        findBlocker: async () =>
            (await isAnotherCopyRunning(exePath))
                ? 'Another CTA Video Generator window is open. Close it, then try again.'
                : null,
        saveWork: () => {
            const window = getWindow();
            if (!window) return Promise.resolve();
            return new Promise<void>((resolve, reject) => {
                const timer = setTimeout(() => {
                    onDesignSaved = null;
                    reject(new UpdateError('Your design could not be kept. Use Save Config, then try again.'));
                }, SAVE_TIMEOUT_MS);
                onDesignSaved = () => {
                    clearTimeout(timer);
                    onDesignSaved = null;
                    resolve();
                };
                window.webContents.send('update-save-design');
            });
        },
        quitThen: (action) => {
            installAfterQuit = action;
            app.quit();
        },
        publish: (state) => getWindow()?.webContents.send('update-state', state),
    });

    exports.onChange(() => service.exportChanged());

    ipcMain.handle('update-get-state', () => service.getState());
    ipcMain.handle('update-install', () => service.install());
    ipcMain.handle('update-open-release', async () => {
        const { latestVersion } = service.getState();
        if (latestVersion) await shell.openExternal(`https://github.com/${REPOSITORY}/releases/tag/v${latestVersion}`);
    });
    ipcMain.handle('update-design-saved', async (_event, design: string) => {
        if (!onDesignSaved) return;
        await fs.writeFile(sessionFile, design, 'utf8');
        onDesignSaved?.();
    });
    ipcMain.handle('update-take-design', async () => {
        try {
            const design = await fs.readFile(sessionFile, 'utf8');
            await fs.rm(sessionFile, { force: true });
            return design;
        } catch {
            return null; // no update just happened
        }
    });

    let timer: NodeJS.Timeout | undefined;
    const checkAndSchedule = async () => {
        let next = DAY_MS;
        try {
            await service.check();
        } catch (error) {
            console.error('[Update] Check failed, next try in an hour:', error);
            next = RETRY_MS;
        }
        timer = setTimeout(checkAndSchedule, next);
    };
    void checkAndSchedule();

    app.on('will-quit', (event) => {
        clearTimeout(timer);
        if (!installAfterQuit) return;
        event.preventDefault();
        const install = installAfterQuit;
        installAfterQuit = null;
        try {
            install();
        } catch (error) {
            console.error('[Update] Could not start the installer:', error);
        }
        // The helper waits for this process, so make sure it really ends.
        setTimeout(() => process.exit(0), 3000);
        app.exit(0);
    });

    return service;
}
