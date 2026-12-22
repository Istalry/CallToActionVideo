import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { UpdateState } from '../electron/updater/types';
import { UpdateBanner } from '../src/features/updates/UpdateBanner';

const render = (change: Partial<UpdateState>) => renderToStaticMarkup(
    <UpdateBanner
        update={{
            status: 'available', currentVersion: '1.2.0', latestVersion: '1.3.0', canInstall: true,
            exportRunning: false, percent: 0, reason: null, ...change,
        }}
        onInstall={() => {}} onLater={() => {}} onViewRelease={() => {}}
    />,
);
const buttons = (html: string) => [...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((match) => match[1]);

describe('UpdateBanner', () => {
    it('offers the update in an installed copy', () => {
        expect(buttons(render({}))).toEqual(['View release', 'Later', 'Update and restart']);
    });

    it('offers only the release page in a copy that cannot install', () => {
        expect(buttons(render({ canInstall: false }))).toEqual(['Later', 'View release']);
    });

    it('explains why the button is off during an export', () => {
        const html = render({ exportRunning: true });
        expect(html).toContain('You can update when your export finishes.');
        expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Update and restart/);
        expect(render({ status: 'failed', exportRunning: true })).toContain('You can try again when your export finishes.');
    });

    it('shows real progress values and no buttons while it works', () => {
        const html = render({ status: 'downloading', percent: 42 });
        expect(html).toContain('role="progressbar"');
        expect(html).toContain('aria-valuenow="42"');
        expect(html).toContain('Step 1 of 2: Downloading, 42%');
        expect(buttons(html)).toEqual([]);
        expect(buttons(render({ status: 'waiting-for-export' }))).toEqual([]);
        expect(buttons(render({ status: 'restarting' }))).toEqual([]);
    });

    it('shows the reason of a failure and offers another try', () => {
        const html = render({ status: 'failed', reason: 'The release is not signed.' });
        expect(html).toContain('The release is not signed.');
        expect(buttons(html)).toEqual(['View release', 'Later', 'Try again']);
    });
});
