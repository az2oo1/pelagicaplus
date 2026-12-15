import { getApi } from '@/api/getApi';
import { useQuery } from '@tanstack/react-query';
import { getItemsApi } from '@jellyfin/sdk/lib/utils/api/items-api';
import type { BaseItemDto, MediaType } from '@jellyfin/sdk/lib/generated-client/models';
import { getRetryConfig } from '@/utils/authErrorHandler';

export interface UsePlaylistsOptions {
    mediaTypes?: MediaType[];
}

export function usePlaylists(
    userId: string | null | undefined,
    options?: UsePlaylistsOptions
) {
    const mediaTypes = options?.mediaTypes;

    return useQuery<BaseItemDto[]>({
        queryKey: ['playlists', userId, mediaTypes],
        queryFn: async (): Promise<BaseItemDto[]> => {
            const api = getApi();
            const itemsApi = getItemsApi(api);
            const response = await itemsApi.getItems({
                userId: userId!,
                includeItemTypes: ['Playlist'],
                mediaTypes,
                sortBy: ['SortName'],
                sortOrder: ['Ascending'],
                recursive: true,
            });
            return response.data.Items || [];
        },
        enabled: !!userId,
        ...getRetryConfig(),
    });
}
