import { memo } from 'react';
import type React from 'react';
import { ChevronRight } from 'lucide-react';
import SectionScroller from '@/components/SectionScroller';
import { Skeleton } from '@/components/ui/skeleton';
import SeerrItem from '@/components/SeerrItem';
import { useConfig } from '@/hooks/api/useConfig';
import {
    useSeerrPopularMovies,
    useSeerrPopularSeries,
    useSeerrTrending,
} from '@/hooks/api/useSeerrDiscover';
import type { SeerrResult } from '@/hooks/api/useSeerrSearch';

interface SeerrDiscoverRowProps {
    title?: React.ReactNode;
}

const skeletonItems = Array.from({ length: 6 }, (_, index) => (
    <div key={index} className="w-36 lg:w-44 2xl:w-52 shrink-0">
        <Skeleton className="w-36 h-54 lg:w-44 lg:h-64 2xl:w-52 2xl:h-80 rounded-md mb-2" />
        <Skeleton className="w-32 lg:w-40 2xl:w-48 h-4 mb-1" />
        <Skeleton className="w-20 lg:w-24 2xl:w-28 h-3" />
    </div>
));

function getDiscoverUrl(seerrUrl: string | undefined, type: 'trending' | 'movies' | 'tv') {
    if (!seerrUrl) return undefined;
    try {
        const url = new URL(seerrUrl);
        const trimmed = url.pathname.replace(/\/+$/, '');
        url.pathname = `${trimmed}/discover/${type}`;
        return url.toString();
    } catch {
        return undefined;
    }
}

const SeerrDiscoverRowBase = ({
    title,
    allLink,
    items,
    isLoading,
}: SeerrDiscoverRowProps & {
    allLink?: string;
    items: SeerrResult[] | undefined;
    isLoading: boolean;
}) => {
    if (isLoading) {
        return (
            <SectionScroller
                title={<h2 className="text-2xl font-bold flex items-center gap-2">{title}</h2>}
                items={skeletonItems}
                contentInset
            />
        );
    }

    if (!items || items.length === 0) {
        return null;
    }

    return (
        <SectionScroller
            title={
                allLink ? (
                    <a
                        href={allLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 group cursor-pointer w-fit transition-colors"
                    >
                        <h2 className="text-2xl font-bold">{title}</h2>
                        <ChevronRight className="w-7 h-7 opacity-50 group-hover:opacity-100 transition-opacity" />
                    </a>
                ) : (
                    <h2 className="text-2xl font-bold flex items-center gap-2">{title}</h2>
                )
            }
            items={items.map((item) => (
                <div key={`${item.mediaType}-${item.id}`} className="w-36 lg:w-44 2xl:w-52 shrink-0">
                    <SeerrItem item={item} />
                </div>
            ))}
            contentInset
        />
    );
};

export const SeerrTrendingRow = memo(({ title }: SeerrDiscoverRowProps) => {
    const { config } = useConfig();
    const { data, isLoading } = useSeerrTrending();

    if (!config?.seerrUrl) return null;

    return (
        <SeerrDiscoverRowBase
            title={title}
            allLink={getDiscoverUrl(config.seerrUrl, 'trending')}
            items={data}
            isLoading={isLoading}
        />
    );
});

export const SeerrPopularMoviesRow = memo(({ title }: SeerrDiscoverRowProps) => {
    const { config } = useConfig();
    const { data, isLoading } = useSeerrPopularMovies();

    if (!config?.seerrUrl) return null;

    return (
        <SeerrDiscoverRowBase
            title={title}
            allLink={getDiscoverUrl(config.seerrUrl, 'movies')}
            items={data}
            isLoading={isLoading}
        />
    );
});

export const SeerrPopularSeriesRow = memo(({ title }: SeerrDiscoverRowProps) => {
    const { config } = useConfig();
    const { data, isLoading } = useSeerrPopularSeries();

    if (!config?.seerrUrl) return null;

    return (
        <SeerrDiscoverRowBase
            title={title}
            allLink={getDiscoverUrl(config.seerrUrl, 'tv')}
            items={data}
            isLoading={isLoading}
        />
    );
});
