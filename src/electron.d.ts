import type { UpdateState } from '../electron/updater/types';

export interface ElectronAPI {
    ffmpegStart: (options: { width: number; height: number; fps: number; bitrate: number; filename: string }) => Promise<void>;
    ffmpegFeed: (chunk: ArrayBuffer) => Promise<void>;
    ffmpegFinish: () => Promise<void>;
    ffmpegCancel: () => Promise<void>;
    selectSavePath: (format?: 'webm' | 'mov') => Promise<string | null>;

    getUpdateState: () => Promise<UpdateState>;
    onUpdateState: (callback: (state: UpdateState) => void) => () => void;
    installUpdate: () => Promise<void>;
    openReleasePage: () => Promise<void>;
    onSaveDesign: (callback: () => void) => () => void;
    designSaved: (design: string) => Promise<void>;
    takeSavedDesign: () => Promise<string | null>;
}

declare global {
    interface Window {
        electron: ElectronAPI;
    }
}
