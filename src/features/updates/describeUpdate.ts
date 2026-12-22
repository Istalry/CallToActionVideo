import type { UpdateState } from '../../../electron/updater/types';

export interface UpdateText {
    title: string;
    detail: string;
    /** What a screen reader hears when the state changes. Leaves the percentage out. */
    announcement: string;
}

/** The banner's wording for each state. */
export const describeUpdate = (update: UpdateState): UpdateText => {
    const { status, latestVersion, currentVersion, canInstall, exportRunning, percent, reason } = update;
    const text = (title: string, detail: string, announcement = `${title}. ${detail}`): UpdateText =>
        ({ title, detail, announcement });

    switch (status) {
        case 'downloading':
            return text(`Updating to ${latestVersion}`, `Step 1 of 2 · Downloading · ${percent}%`,
                `Updating to ${latestVersion}. Step 1 of 2: downloading.`);
        case 'waiting-for-export':
            return text(`Version ${latestVersion} is ready`, 'It installs as soon as your export finishes.');
        case 'restarting':
            return text(`Updating to ${latestVersion}`, 'Step 2 of 2 · Installing. The app closes for about a minute, then reopens.');
        case 'failed':
            return text(`Could not update to ${latestVersion}`, exportRunning
                ? 'You can try again when your export finishes.'
                : reason ?? 'Something went wrong. Try again.');
        default: {
            const title = `Version ${latestVersion} is available`;
            if (!canInstall) return text(title, `You have ${currentVersion}. This copy can't update itself: get the installer from the release page.`);
            if (exportRunning) return text(title, 'You can update when your export finishes.');
            return text(title, `You have ${currentVersion}. Your current design is kept.`);
        }
    }
};
