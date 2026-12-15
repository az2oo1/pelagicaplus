import { useQuery } from '@tanstack/react-query';
import { useConfig } from './useConfig';
import { seerrFetch } from '@/api/seerrClient';
import type { SeerrResult } from './useSeerrSearch';

export interface SeerrPersonCombinedCredits {
    id: number;
    cast: SeerrResult[];
    crew: SeerrResult[];
}

export function useSeerrPersonCredits(
    tmdbPersonId: string | undefined,
    usernameFromUi?: string
) {
    const { config } = useConfig();
    const { seerrUrl } = config || {};

    return useQuery<SeerrPersonCombinedCredits | null>({
        queryKey: ['seerrPersonCredits', tmdbPersonId, seerrUrl, usernameFromUi],
        queryFn: async () => {
            if (!seerrUrl || !tmdbPersonId) return null;

            const res = await seerrFetch(
                `/api/seerr/person/${encodeURIComponent(tmdbPersonId)}/combined_credits`,
                { username: usernameFromUi }
            );

            if (!res.ok) return null;
            return res.json();
        },
        enabled: !!seerrUrl && !!tmdbPersonId,
        staleTime: 10 * 60 * 1000,
        retry: false,
    });
}
