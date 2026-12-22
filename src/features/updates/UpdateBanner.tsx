import React from 'react';
import { AlertTriangle, ArrowUpCircle } from 'lucide-react';
import type { UpdateState } from '../../../electron/updater/types';
import { Button } from '../../components/ui/Button';
import { describeUpdate } from './describeUpdate';

interface UpdateBannerProps {
    update: UpdateState;
    onInstall: () => void;
    onLater: () => void;
    onViewRelease: () => void;
}

const BUTTON = 'h-9 whitespace-nowrap';
/** The main action here, but tinted: "Export Video" stays the only solid purple button on the screen. */
const Highlighted: React.FC<React.ComponentProps<typeof Button>> = (props) => (
    <Button
        variant="secondary"
        {...props}
        className={`${BUTTON} !bg-primary/20 !border-primary !text-violet-100 enabled:hover:!bg-primary/40`}
    />
);

export const UpdateBanner: React.FC<UpdateBannerProps> = ({ update, onInstall, onLater, onViewRelease }) => {
    const { status, percent, canInstall, exportRunning } = update;
    const { title, detail } = describeUpdate(update);
    const hasFailed = status === 'failed';
    const isWorking = status === 'downloading' || status === 'waiting-for-export' || status === 'restarting';

    return (
        <section aria-label="App update" className="relative bg-surface border-b border-gray-800 px-6 py-2.5 min-h-[58px] flex flex-wrap items-center gap-3 z-10">
            {hasFailed
                ? <AlertTriangle aria-hidden className="w-5 h-5 shrink-0 text-amber-400" />
                : <ArrowUpCircle aria-hidden className="w-5 h-5 shrink-0 text-violet-400" />}

            <div className="min-w-[14rem] flex-1">
                <p className="text-sm font-medium text-white">{title}</p>
                <p className="text-xs text-gray-400 tabular-nums">{detail}</p>
            </div>

            {!isWorking && (
                <div className="flex items-center gap-2 shrink-0 ml-auto">
                    {canInstall && <Button variant="ghost" className={BUTTON} onClick={onViewRelease}>View release</Button>}
                    <Button variant="secondary" className={BUTTON} onClick={onLater}>Later</Button>
                    {canInstall ? (
                        <Highlighted onClick={onInstall} disabled={exportRunning}>
                            {hasFailed ? 'Try again' : 'Update and restart'}
                        </Highlighted>
                    ) : (
                        <Highlighted onClick={onViewRelease}>View release</Highlighted>
                    )}
                </div>
            )}

            {status === 'downloading' && (
                <div
                    role="progressbar"
                    aria-label="Update progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    aria-valuetext={`Step 1 of 2: Downloading, ${percent}%`}
                    className="absolute inset-x-0 bottom-0 h-1 bg-gray-800"
                >
                    <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${percent}%` }} />
                </div>
            )}
            {status === 'restarting' && (
                <div
                    role="progressbar"
                    aria-label="Update progress"
                    aria-valuetext="Step 2 of 2: Installing"
                    className="absolute inset-x-0 bottom-0 h-1 bg-primary motion-safe:animate-pulse"
                />
            )}
        </section>
    );
};
