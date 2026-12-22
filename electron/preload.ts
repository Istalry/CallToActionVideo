import { contextBridge, ipcRenderer } from 'electron';
import type { UpdateState } from './updater/types.js';

interface FfmpegOptions {
    width: number;
    height: number;
    fps: number;
    bitrate: number;
    filename: string;
}

/** Subscribes to a message from main and returns the function that unsubscribes. */
function listen<T extends unknown[]>(channel: string, callback: (...args: T) => void): () => void {
    const listener = (_event: Electron.IpcRendererEvent, ...args: unknown[]) => callback(...(args as T));
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('electron', {
    ffmpegStart: (options: FfmpegOptions) => ipcRenderer.invoke('ffmpeg-start', options),
    ffmpegFeed: (chunk: ArrayBuffer) => ipcRenderer.invoke('ffmpeg-feed', chunk),
    ffmpegFinish: () => ipcRenderer.invoke('ffmpeg-finish'),
    ffmpegCancel: () => ipcRenderer.invoke('ffmpeg-cancel'),
    selectSavePath: (format?: 'webm' | 'mov') => ipcRenderer.invoke('dialog-save-path', format),

    getUpdateState: () => ipcRenderer.invoke('update-get-state'),
    onUpdateState: (callback: (state: UpdateState) => void) => listen('update-state', callback),
    installUpdate: () => ipcRenderer.invoke('update-install'),
    openReleasePage: () => ipcRenderer.invoke('update-open-release'),
    onSaveDesign: (callback: () => void) => listen('update-save-design', callback),
    designSaved: (design: string) => ipcRenderer.invoke('update-design-saved', design),
    takeSavedDesign: () => ipcRenderer.invoke('update-take-design'),
});
