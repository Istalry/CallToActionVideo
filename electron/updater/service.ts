import { UpdateError } from './errors.js';
import { verifySignedRelease } from './signature.js';
import type { UpdateState } from './types.js';
import { isNewer } from './version.js';

/** What the service needs from electron-updater. Tests replace it, so they never download anything. */
export interface UpdateBackend {
    setFeedURL(url: string): void;
    /** The version the feed offers, or null when it is not newer. */
    checkForUpdates(): Promise<string | null>;
    /** Downloads the installer and returns the base64 SHA-512 of the file on disk. */
    downloadUpdate(onProgress: (percent: number) => void): Promise<string>;
    /** Starts the helper that installs once this process has exited. */
    startInstallerAfterExit(version: string): void;
}

export interface UpdateServiceDeps {
    currentVersion: string;
    canInstall: boolean;
    backend: UpdateBackend;
    publicKey?: string;
    findLatestVersion(): Promise<string | null>;
    feedUrlFor(version: string): string;
    readSignedManifest(feedUrl: string): Promise<{ manifest: Buffer; signature: string }>;
    exports: { readonly running: boolean; whenIdle(): Promise<void> };
    /** Why the app cannot be replaced right now, as a sentence for the user, or null. */
    findBlocker(): Promise<string | null>;
    /** Stores the design being edited, so the restarted app can bring it back. */
    saveWork(): Promise<void>;
    quitThen(action: () => void): void;
    publish(state: UpdateState): void;
}

const DOWNLOAD_FAILED = 'The download did not finish. Check your connection, then try again.';

export class UpdateService {
    private state: UpdateState;
    private readonly deps: UpdateServiceDeps;

    constructor(deps: UpdateServiceDeps) {
        this.deps = deps;
        this.state = {
            status: 'idle',
            currentVersion: deps.currentVersion,
            latestVersion: null,
            canInstall: deps.canInstall,
            exportRunning: deps.exports.running,
            percent: 0,
            reason: null,
        };
    }

    getState(): UpdateState {
        return this.state;
    }

    exportChanged(): void {
        this.set({ exportRunning: this.deps.exports.running });
    }

    /** Looks for a newer version. Never downloads. Rejects when the check itself fails. */
    async check(): Promise<void> {
        if (this.busy) return;
        const latest = await this.deps.findLatestVersion();
        if (this.busy || !latest || !isNewer(latest, this.deps.currentVersion)) return;
        if (latest === this.state.latestVersion) return;
        this.set({ status: 'available', latestVersion: latest, percent: 0, reason: null });
    }

    /** Installs the version the last check found. The caller cannot choose another one. */
    async install(): Promise<void> {
        const version = this.state.latestVersion;
        if (!version || !this.deps.canInstall || this.busy || this.deps.exports.running) return;

        this.set({ status: 'downloading', percent: 0, reason: null });
        try {
            await this.assertNoBlocker();
            await this.download(version);

            // An export may have started during the download. Let it finish.
            if (this.deps.exports.running) {
                this.set({ status: 'waiting-for-export' });
                await this.deps.exports.whenIdle();
            }
            // From here on, main refuses new exports.
            this.set({ status: 'restarting' });
            await this.assertNoBlocker();
            await this.deps.saveWork();
            this.deps.quitThen(() => this.deps.backend.startInstallerAfterExit(version));
        } catch (error) {
            console.error('[Update] Failed:', error);
            this.set({ status: 'failed', reason: error instanceof UpdateError ? error.message : DOWNLOAD_FAILED });
        }
    }

    private get busy(): boolean {
        return ['downloading', 'waiting-for-export', 'restarting'].includes(this.state.status);
    }

    private async download(version: string): Promise<void> {
        const { backend } = this.deps;
        const feedUrl = this.deps.feedUrlFor(version);

        // The signature comes first: nothing from an unsigned release is ever downloaded.
        const { manifest, signature } = await this.deps.readSignedManifest(feedUrl);
        const signed = verifySignedRelease(manifest, signature, this.deps.publicKey);
        if (signed.version !== version) throw new UpdateError('The signed release is a different version.');

        backend.setFeedURL(feedUrl);
        const offered = await backend.checkForUpdates();
        if (offered !== version) throw new UpdateError('The release page offered a different version.');

        const sha512 = await backend.downloadUpdate((percent) => {
            const whole = Math.min(100, Math.floor(percent));
            if (whole !== this.state.percent) this.set({ percent: whole });
        });
        // electron-updater checked its own copy of latest.yml. Only ours has a verified signature.
        if (sha512 !== signed.sha512) {
            throw new UpdateError('The downloaded file does not match the signed release, so it was not installed.');
        }
    }

    private async assertNoBlocker(): Promise<void> {
        const blocker = await this.deps.findBlocker();
        if (blocker) throw new UpdateError(blocker);
    }

    private set(change: Partial<UpdateState>): void {
        this.state = { ...this.state, ...change };
        this.deps.publish(this.state);
    }
}
