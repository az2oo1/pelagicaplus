import type { AppConfig } from '@/hooks/api/useConfig';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { getPrimaryImageUrl } from '@/utils/jellyfinUrls';
import { getUserId } from '@/utils/localstorageCredentials';
import { usePlaylistItems } from '@/hooks/api/playlist/usePlaylistItems';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { ImageOff, Play, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildPlayerUrl } from '@/utils/playerUrl';
import BaseMediaPage from './BaseMediaPage';
import BaseMusicListPage from './BaseMusicListPage';
import DetailBadges from './DetailBadges';
import { Skeleton } from '@/components/ui/skeleton';
import PlaylistEntryRow, { PlaylistEntryRowSkeleton } from './PlaylistEntryRow';
import ItemAdminButton from '@/components/ItemAdminButton';
import FavoriteButton from '@/components/FavoriteButton';
import { SortablePlaylist, SortablePlaylistRow } from '@/components/SortablePlaylist';
import { usePlaylistRows } from '@/hooks/usePlaylistRows';

interface PlaylistPageProps {
    item: BaseItemDto;
    config: AppConfig;
}

function getPlaylistEntryDetail(entry: BaseItemDto): string | undefined {
    if (entry.Type === 'Episode') {
        const episode =
            entry.ParentIndexNumber != null && entry.IndexNumber != null
                ? `S${entry.ParentIndexNumber} E${entry.IndexNumber}`
                : undefined;
        return [entry.SeriesName, episode].filter(Boolean).join(' · ') || undefined;
    }
    if (entry.ProductionYear) return entry.ProductionYear.toString();
    if (entry.PremiereDate) return new Date(entry.PremiereDate).getFullYear().toString();
    return undefined;
}

function isPlayableEntry(entry: BaseItemDto): boolean {
    return !!entry.Id && entry.Type !== 'Photo';
}

function isDisplayableEntry(entry: BaseItemDto): boolean {
    return !!entry.Id && entry.Type !== 'Audio';
}

const VideoPlaylistPage = ({ item, config }: PlaylistPageProps) => {
    const { t } = useTranslation('item');
    const [primaryImageError, setPrimaryImageError] = useState(false);
    const [isPosterLoaded, setIsPosterLoaded] = useState(false);
    const { data: playlistEntries, isLoading } = usePlaylistItems(item.Id, getUserId());
    const rows = usePlaylistRows(playlistEntries, isDisplayableEntry);
    const entries = useMemo(() => rows.map((row) => row.entry), [rows]);
    const location = useLocation();
    const navigate = useNavigate();
    const backUrl = location.pathname + location.search;

    const playableEntries = useMemo(() => entries.filter(isPlayableEntry), [entries]);
    const nextEntry =
        playableEntries.find((entry) => !entry.UserData?.Played) ?? playableEntries[0];

    const handleShuffle = () => {
        if (!playableEntries.length) return;
        const randomEntry = playableEntries[Math.floor(Math.random() * playableEntries.length)];
        navigate(buildPlayerUrl(randomEntry.Id!, backUrl));
    };

    return (
        <BaseMediaPage
            itemId={item.Id || ''}
            name={item.Name || ''}
            showLogo={false}
            topPadding={false}
        >
            <div className="pt-24 sm:pt-32 pb-12 px-4 sm:px-12 max-w-7xl mx-auto w-full flex flex-col gap-12">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start relative z-10 w-full">
                    {/* Poster */}
                    <div className="w-48 sm:w-64 md:w-72 lg:w-80 shrink-0 mx-auto lg:mx-0">
                        <div className="relative aspect-square w-full rounded-xl overflow-hidden shadow-2xl shadow-black/85 border border-white/10 bg-muted flex items-center justify-center">
                            {!primaryImageError ? (
                                <>
                                    <Skeleton className="absolute inset-0 w-full h-full rounded-xl" />
                                    <img
                                        src={getPrimaryImageUrl(
                                            item.Id || '',
                                            { width: 640, height: 640 },
                                            item.ImageTags?.Primary
                                        )}
                                        alt={item.Name + ' Primary'}
                                        className={[
                                            'object-cover rounded-xl w-full h-full relative z-10',
                                            'transition-[filter,opacity] duration-700 ease-out',
                                            isPosterLoaded
                                                ? 'blur-0 opacity-100'
                                                : 'blur-md opacity-0',
                                        ].join(' ')}
                                        onLoad={() => setIsPosterLoaded(true)}
                                        onError={() => setPrimaryImageError(true)}
                                    />
                                </>
                            ) : (
                                <ImageOff className="text-muted-foreground w-12 h-12" />
                            )}
                        </div>
                    </div>

                    {/* Details */}
                    <div className="flex-1 flex flex-col gap-5 w-full text-left">
                        <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            {t('playlist')}
                        </span>
                        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-2 text-wrap balance">
                            {item.Name}
                        </h1>

                        <DetailBadges item={item} appConfig={config} />

                        <div className="flex flex-wrap gap-2.5 items-center mt-2">
                            {nextEntry ? (
                                <Button
                                    className="w-fit bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-4 py-2 shadow-lg hover:scale-105 active:scale-95 transition-transform duration-200 ease-out"
                                    asChild
                                >
                                    <Link to={buildPlayerUrl(nextEntry.Id!, backUrl)}>
                                        <Play className="mr-1.5 h-4 w-4 fill-current" />
                                        {t('play')}
                                    </Link>
                                </Button>
                            ) : (
                                <Button className="w-fit" disabled>
                                    <Play className="mr-1.5 h-4 w-4" />
                                    {isLoading ? t('loading') : t('play')}
                                </Button>
                            )}
                            <Button
                                variant="secondary"
                                className="w-fit"
                                onClick={handleShuffle}
                                disabled={!playableEntries.length}
                            >
                                <Shuffle className="mr-1.5 h-4 w-4" />
                                {t('shuffle', 'Shuffle')}
                            </Button>
                            <FavoriteButton
                                item={item}
                                showFavoriteButton={
                                    item.Type && config.itemPage?.favoriteButton?.includes(item.Type)
                                }
                            />
                            <ItemAdminButton item={item} />
                        </div>

                        {item.Overview && (
                            <p className="text-base sm:text-lg text-foreground/90 leading-relaxed font-normal max-w-3xl mt-2 whitespace-pre-line">
                                {item.Overview.replace(/<br\s*\/?>/gi, '\n')}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-3">
                    <h3 className="text-3xl font-bold">{t('playlist')}</h3>
                    {isLoading ? (
                        <div className="flex flex-col gap-1">
                            {Array.from({ length: 6 }, (_, i) => (
                                <PlaylistEntryRowSkeleton key={i} />
                            ))}
                        </div>
                    ) : rows.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {t('empty_playlist', 'This playlist is empty.')}
                        </p>
                    ) : (
                        <SortablePlaylist playlistId={item.Id} rows={rows}>
                            <div className="flex flex-col gap-1">
                                {rows.map((row, index) => (
                                    <SortablePlaylistRow
                                        key={row.sortId}
                                        row={row}
                                        handleClassName="absolute inset-y-0 left-0 sm:-left-6 z-10"
                                    >
                                        <PlaylistEntryRow
                                            entry={row.entry}
                                            index={index}
                                            detail={getPlaylistEntryDetail(row.entry)}
                                            backUrl={backUrl}
                                            playable={isPlayableEntry(row.entry)}
                                            playlistId={item.Id}
                                        />
                                    </SortablePlaylistRow>
                                ))}
                            </div>
                        </SortablePlaylist>
                    )}
                </div>
            </div>
        </BaseMediaPage>
    );
};

const PlaylistPage = ({ item, config }: PlaylistPageProps) => {
    const { t } = useTranslation('item');

    if (item.MediaType === 'Audio') {
        return <BaseMusicListPage item={item} config={config} listType={t('playlist')} />;
    }

    return <VideoPlaylistPage item={item} config={config} />;
};

export default PlaylistPage;
