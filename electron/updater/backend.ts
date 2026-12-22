import { app } from 'electron';
import electronUpdater from 'electron-updater';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { startHelper } from './helper.js';
import type { UpdateBackend } from './service.js';

async function sha512Base64(file: string): Promise<string> {
    const hash = crypto.createHash('sha512');
    await pipeline(fs.createReadStream(file), hash);
    return hash.digest('base64');
}

/** The real backend. Call it only in an installed copy: electron-updater needs app-update.yml. */
export function createBackend(relaunchArgs: string[]): UpdateBackend {
    const updater = electronUpdater.autoUpdater;
    updater.autoDownload = false;
    updater.autoInstallOnAppQuit = false;
    updater.allowDowngrade = false;
    // Rebuild the new installer from the copy the last setup left in the updater's cache, and download
    // only the blocks that changed. Any problem falls back to the full download.
    updater.disableDifferentialDownload = false;
    let installerPath: string | null = null;

    return {
        // GitHub's download servers answer one range per request.
        setFeedURL: (url) => updater.setFeedURL({ provider: 'generic', url, useMultipleRangeRequest: false }),
        checkForUpdates: async () => {
            const result = await updater.checkForUpdates();
            return result?.isUpdateAvailable ? result.updateInfo.version : null;
        },
        downloadUpdate: async (onProgress) => {
            const listener = (progress: { percent: number }) => onProgress(progress.percent);
            updater.on('download-progress', listener);
            try {
                const files = await updater.downloadUpdate();
                const installer = files.find((file) => file.toLowerCase().endsWith('.exe'));
                if (!installer) throw new Error('No installer in the download');
                installerPath = installer;
                return await sha512Base64(installer);
            } finally {
                updater.off('download-progress', listener);
            }
        },
        startInstallerAfterExit: (version) => {
            if (!installerPath) throw new Error('Nothing was downloaded');
            startHelper({
                appName: 'CTA Video Generator',
                version,
                pid: process.pid,
                installerPath,
                appPath: app.getPath('exe'),
                appArgs: ['--updated', ...relaunchArgs],
            });
        },
    };
}
