import React, { useState } from 'react';
import { useDesignAcrossUpdates, useUpdate } from '../../hooks/useUpdate';
import { UpdateBanner } from './UpdateBanner';
import { describeUpdate } from './describeUpdate';

/** Connects the banner to the main process and remembers "Later" until the app is closed. */
export const UpdateNotice: React.FC = () => {
    useDesignAcrossUpdates();
    const update = useUpdate();
    const [postponed, setPostponed] = useState<string | null>(null);

    const canPostpone = update?.status === 'available' || update?.status === 'failed';
    const isHidden = !update || update.status === 'idle' || (canPostpone && update.latestVersion === postponed);

    return (
        <>
            {/* Always present, so screen readers announce what later appears in it. */}
            <p role="status" className="sr-only">{isHidden ? '' : describeUpdate(update).announcement}</p>
            {!isHidden && (
                <UpdateBanner
                    update={update}
                    onInstall={() => void window.electron.installUpdate()}
                    onLater={() => setPostponed(update.latestVersion)}
                    onViewRelease={() => void window.electron.openReleasePage()}
                />
            )}
        </>
    );
};
