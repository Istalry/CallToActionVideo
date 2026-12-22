/** Shared with the renderer through src/electron.d.ts. Keep this file free of imports. */
export type UpdateStatus =
    | 'idle'
    | 'available'
    | 'downloading'
    | 'waiting-for-export'
    | 'restarting'
    | 'failed';

export interface UpdateState {
    status: UpdateStatus;
    currentVersion: string;
    /** The newer version the last check found, or null. */
    latestVersion: string | null;
    /** False in development and in an unpacked folder: those copies only offer the release page. */
    canInstall: boolean;
    exportRunning: boolean;
    /** Download progress, 0 to 100. */
    percent: number;
    /** Why the update failed, as a sentence for the user. */
    reason: string | null;
}
