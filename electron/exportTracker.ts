/**
 * Knows whether a video export is running, so an update never closes the app in the middle of one.
 * An export starts with the save dialog and ends when ffmpeg exits.
 */
export type ExportStage = 'dialog' | 'ffmpeg';

export class ExportTracker {
    private readonly stages = new Set<ExportStage>();
    private readonly listeners = new Set<() => void>();

    get running(): boolean {
        return this.stages.size > 0;
    }

    begin(stage: ExportStage): void {
        this.change(() => this.stages.add(stage));
    }

    end(stage: ExportStage): void {
        this.change(() => this.stages.delete(stage));
    }

    onChange(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    whenIdle(): Promise<void> {
        if (!this.running) return Promise.resolve();
        return new Promise((resolve) => {
            const stop = this.onChange(() => {
                if (this.running) return;
                stop();
                resolve();
            });
        });
    }

    private change(apply: () => void): void {
        const before = this.running;
        apply();
        if (this.running !== before) [...this.listeners].forEach((listener) => listener());
    }
}
