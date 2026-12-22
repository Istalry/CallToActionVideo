import { useEffect, useState } from 'react';
import type { UpdateState } from '../../electron/updater/types';
import { useStore } from '../store/useStore';
import { serializeDesign } from '../utils/designSession';

/** Follows the update state that the main process owns. Null in a plain browser. */
export const useUpdate = (): UpdateState | null => {
    const [state, setState] = useState<UpdateState | null>(null);

    useEffect(() => {
        if (!window.electron) return;
        const stop = window.electron.onUpdateState(setState);
        void window.electron.getUpdateState().then(setState);
        return stop;
    }, []);

    return state;
};

/** Keeps the current design across the restart of an update. */
export const useDesignAcrossUpdates = () => {
    useEffect(() => {
        if (!window.electron) return;
        void window.electron.takeSavedDesign().then((design) => {
            if (design) useStore.getState().loadConfig(JSON.parse(design));
        }).catch((error) => console.error('Failed to restore the design:', error));

        return window.electron.onSaveDesign(() => {
            // Without an answer, main cancels the update and tells the user.
            serializeDesign(useStore.getState())
                .then(window.electron.designSaved)
                .catch((error) => console.error('Failed to save the design:', error));
        });
    }, []);
};
