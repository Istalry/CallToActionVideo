import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

/** Switch used to test updates against a local server. Only loopback http addresses count. */
export const FEED_SWITCH = '--update-feed=';

export function parseTestFeed(argv: string[]): string | null {
    const value = argv.find((arg) => arg.startsWith(FEED_SWITCH))?.slice(FEED_SWITCH.length);
    if (!value || !URL.canParse(value)) return null;
    const url = new URL(value);
    const isLoopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    return url.protocol === 'http:' && isLoopback ? url.href.replace(/\/+$/, '') : null;
}

/**
 * True for a copy the setup program installed, in a folder this user can write to.
 * The setup program puts "Uninstall <app>.exe" beside the app; an unpacked folder or a zip has none.
 */
export function isInstalledCopy(exePath: string): boolean {
    const folder = path.dirname(exePath);
    return fs.existsSync(path.join(folder, `Uninstall ${path.basename(exePath)}`)) && canWrite(folder);
}

/** Writes a file to find out: on Windows, fs.access ignores the folder's permissions. */
function canWrite(folder: string): boolean {
    const probe = path.join(folder, `.update-write-probe-${process.pid}`);
    try {
        fs.writeFileSync(probe, '');
    } catch {
        return false;
    }
    fs.rmSync(probe, { force: true });
    return true;
}

/** The installer closes every running copy, so an export in a second window would be cut short. */
export async function isAnotherCopyRunning(exePath: string): Promise<boolean> {
    const script = `@(Get-CimInstance Win32_Process | Where-Object {
        $_.ExecutablePath -eq $env:CTA_EXE -and $_.ProcessId -ne ${process.pid} -and $_.CommandLine -notmatch '--type='
    }).Count`;
    try {
        const { stdout } = await promisify(execFile)(
            'powershell.exe',
            ['-NoProfile', '-NonInteractive', '-Command', script],
            { env: { ...process.env, CTA_EXE: exePath }, timeout: 15_000, windowsHide: true },
        );
        return Number(stdout.trim()) > 0;
    } catch (error) {
        console.error('[Update] Could not look for other copies:', error);
        return false;
    }
}
