import { getAccessToken, getServerUrl } from '@/utils/localstorageCredentials';
import { useQuery } from '@tanstack/react-query';
import { withBasePath } from '@/utils/basePath';

export interface StudioSummary {
    id: string;
    name: string;
    count: number;
    hasThumb?: boolean;
    thumbType?: string;
}

export function useStudiosByItemCount(limit: number = 20, hasThumb: boolean = false) {
    return useQuery({
        queryKey: ['studios', 'byItemCount', limit, hasThumb],
        queryFn: async () => {
            const server = getServerUrl();
            const token = getAccessToken();

            if (!server || !token) {
                return [] as StudioSummary[];
            }

            const params = new URLSearchParams({
                jellyfin_url: server,
                limit: String(limit),
                hasThumb: String(hasThumb),
            });

            const response = await fetch(withBasePath(`/api/studios?${params.toString()}`), {
                headers: {
                    Authorization: token,
                },
            });

            if (!response.ok) {
                throw new Error('Failed to fetch studios');
            }

            return (await response.json()) as StudioSummary[];
        },
    });
}
