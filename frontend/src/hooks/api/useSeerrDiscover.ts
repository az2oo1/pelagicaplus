import { useQuery } from '@tanstack/react-query';
import { useConfig } from './useConfig';
import { seerrFetch } from '@/api/seerrClient';
import type { SeerrResult, SeerrSearchResponse } from './useSeerrSearch';

function useSeerrDiscoverList(
    key: string,
    endpoint: string,
    defaultMediaType?: 'movie' | 'tv'
) {
    const { config } = useConfig();
    const seerrUrl = config?.seerrUrl;

    return useQuery<SeerrResult[]>({
        queryKey: ['seerrDiscover', key, seerrUrl],
        queryFn: async () => {
            if (!seerrUrl) return [];
            const res = await seerrFetch(endpoint);
            if (!res.ok) return [];
            const data = (await res.json()) as SeerrSearchResponse;
            return (data.results ?? [])
                .map((item) => ({
                    ...item,
                    mediaType: item.mediaType || defaultMediaType || 'movie',
                }))
                .filter((item) => item.mediaType === 'movie' || item.mediaType === 'tv');
        },
        enabled: !!seerrUrl,
        staleTime: 10 * 60 * 1000,
        retry: false,
    });
}

export function useSeerrTrending() {
    return useSeerrDiscoverList('trending', '/api/seerr/discover/trending');
}

export function useSeerrPopularMovies() {
    return useSeerrDiscoverList('popularMovies', '/api/seerr/discover/movies', 'movie');
}

export function useSeerrPopularSeries() {
    return useSeerrDiscoverList('popularSeries', '/api/seerr/discover/tv', 'tv');
}
