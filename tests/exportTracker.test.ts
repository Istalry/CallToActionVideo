import { describe, expect, it, vi } from 'vitest';
import { ExportTracker } from '../electron/exportTracker';

describe('ExportTracker', () => {
    it('runs from the save dialog until ffmpeg ends', async () => {
        const tracker = new ExportTracker();
        const changed = vi.fn();
        tracker.onChange(changed);

        tracker.begin('dialog');
        tracker.begin('ffmpeg');
        tracker.end('dialog');
        expect(tracker.running).toBe(true);
        expect(changed).toHaveBeenCalledTimes(1);

        const idle = vi.fn();
        const waiting = tracker.whenIdle().then(idle);
        await Promise.resolve();
        expect(idle).not.toHaveBeenCalled();

        tracker.end('ffmpeg');
        await waiting;
        expect(tracker.running).toBe(false);
        expect(changed).toHaveBeenCalledTimes(2);
    });
});
