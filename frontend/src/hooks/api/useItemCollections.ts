import { useQuery } from '@tanstack/react-query';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { getApi } from '@/api/getApi';
import { getUserId } from '@/utils/localstorageCredentials';
import { getRetryConfig } from '@/utils/authErrorHandler';

export function useItemCollections(itemId: string | null | undefined, enabled: boolean = true) {
    return useQuery<BaseItemDto[]>({
        queryKey: ['itemCollections', itemId],
        queryFn: async (): Promise<BaseItemDto[]> => {
            const api = getApi();
            const response = await api.axiosInstance.get<{ Items?: BaseItemDto[] }>(
                `${api.basePath}/Items/${encodeURIComponent(itemId!)}/Collections`,
                {
                    params: { userId: getUserId() || undefined },
                    validateStatus: (status) => status === 200 || status === 404,
                }
            );

            if (response.status === 404) return [];
            return response.data?.Items || [];
        },
        enabled: !!itemId && enabled,
        staleTime: 5 * 60 * 1000,
        ...getRetryConfig(),
    });
}
