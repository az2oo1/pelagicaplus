import { getApi } from '@/api/getApi';
import { getRetryConfig } from '@/utils/authErrorHandler';
import { getUserId } from '@/utils/localstorageCredentials';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { getUserLibraryApi } from '@jellyfin/sdk/lib/utils/api/user-library-api';
import { useQuery } from '@tanstack/react-query';

export function useLocalTrailers(itemId: string | null | undefined, enabled: boolean = true) {
    return useQuery<BaseItemDto[]>({
        queryKey: ['localTrailers', itemId],
        queryFn: async (): Promise<BaseItemDto[]> => {
            const api = getApi();
            const userLibraryApi = getUserLibraryApi(api);
            const response = await userLibraryApi.getLocalTrailers({
                itemId: itemId!,
                userId: getUserId() || undefined,
            });
            return response.data || [];
        },
        enabled: !!itemId && enabled,
        staleTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
        ...getRetryConfig(),
    });
}
