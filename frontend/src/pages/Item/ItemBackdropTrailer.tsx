import { useLocalTrailers } from '@/hooks/api/useLocalTrailers';
import { getDirectStreamUrl } from '@/utils/jellyfinUrls';
import { Maximize, Minimize, Volume2, VolumeOff } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';

const START_DELAY_MS = 3000;

interface ItemBackdropTrailerVideoProps {
    itemId: string;
    enabled: boolean;
    videoRef: RefObject<HTMLVideoElement | null>;
    muted: boolean;
    isFullscreen: boolean;
    onReadyChange: (ready: boolean) => void;
}

export const ItemBackdropTrailerVideo = ({
    itemId,
    enabled,
    videoRef,
    muted,
    isFullscreen,
    onReadyChange,
}: ItemBackdropTrailerVideoProps) => {
    const { data: localTrailers } = useLocalTrailers(itemId, enabled);
    const firstTrailer = localTrailers?.[0];
    const [readyUrl, setReadyUrl] = useState<string | null>(null);
    const [playingUrl, setPlayingUrl] = useState<string | null>(null);

    const trailerUrl = firstTrailer?.Id
        ? getDirectStreamUrl(firstTrailer.Id, { mediaSourceId: firstTrailer.Id })
        : null;

    const shouldPlay = enabled && !!trailerUrl && playingUrl === trailerUrl;
    const canPlay = shouldPlay && readyUrl === trailerUrl;

    useEffect(() => {
        if (!enabled || !trailerUrl) return;
        const timer = setTimeout(() => setPlayingUrl(trailerUrl), START_DELAY_MS);
        return () => clearTimeout(timer);
    }, [enabled, trailerUrl]);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !shouldPlay) return;

        video.muted = muted;
        video.play().catch(() => {
            if (!video.muted) {
                video.muted = true;
                video.play().catch(() => {});
            }
        });
    }, [shouldPlay, muted, videoRef]);

    useEffect(() => {
        onReadyChange(canPlay);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canPlay]);

    if (!shouldPlay || !trailerUrl) return null;

    return (
        <video
            ref={videoRef}
            src={trailerUrl}
            muted={muted}
            controls={isFullscreen}
            loop
            autoPlay
            playsInline
            onCanPlay={() => setReadyUrl(trailerUrl)}
            className={[
                'absolute inset-0 h-full w-full transition-opacity duration-700',
                isFullscreen ? 'object-contain bg-black' : 'object-cover',
            ].join(' ')}
            style={{ opacity: canPlay ? 0.65 : 0 }}
        />
    );
};

interface ItemBackdropTrailerControlsProps {
    muted: boolean;
    onMutedChange: (muted: boolean) => void;
    isFullscreen: boolean;
    onFullscreenToggle: () => void;
}

export const ItemBackdropTrailerControls = ({
    muted,
    onMutedChange,
    isFullscreen,
    onFullscreenToggle,
}: ItemBackdropTrailerControlsProps) => {
    const MuteIcon = muted ? VolumeOff : Volume2;
    const FullscreenIcon = isFullscreen ? Minimize : Maximize;

    return (
        <div className="fixed top-20 right-4 z-50 flex gap-2 pointer-events-auto">
            <button
                type="button"
                onClick={() => onMutedChange(!muted)}
                className="bg-background/50 hover:bg-background/80 backdrop-blur-md rounded-full p-2.5 shadow-md transition-colors"
                title={muted ? 'Unmute trailer' : 'Mute trailer'}
            >
                <MuteIcon className="w-4 h-4 text-white" />
            </button>
            <button
                type="button"
                onClick={onFullscreenToggle}
                className="bg-background/50 hover:bg-background/80 backdrop-blur-md rounded-full p-2.5 shadow-md transition-colors"
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen trailer'}
            >
                <FullscreenIcon className="w-4 h-4 text-white" />
            </button>
        </div>
    );
};
