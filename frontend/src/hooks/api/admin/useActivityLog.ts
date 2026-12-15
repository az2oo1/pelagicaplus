import { getApi } from '@/api/getApi';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getActivityLogApi } from '@jellyfin/sdk/lib/utils/api/activity-log-api';
import type { ActivityLogApiGetLogEntriesRequest } from '@jellyfin/sdk/lib/generated-client/api/activity-log-api';
import { getServerUrl } from '@/utils/localstorageCredentials';
import { getRetryConfig } from '@/utils/authErrorHandler';

export function useActivityLog(params: ActivityLogApiGetLogEntriesRequest = { limit: 20 }) {
    return useQuery({
        queryKey: ['admin', 'activityLog', getServerUrl(), params],
        queryFn: async () => {
            const response = await getActivityLogApi(getApi()).getLogEntries(params);
            return response.data;
        },
        ...getRetryConfig(),
        staleTime: 30 * 1000,
        refetchInterval: 30 * 1000,
    });
}

export function useInfiniteActivityLog(
    params: Omit<ActivityLogApiGetLogEntriesRequest, 'startIndex' | 'limit'> = {},
    pageSize = 100
) {
    return useInfiniteQuery({
        queryKey: ['admin', 'activityLog', getServerUrl(), 'infinite', params, pageSize],
        queryFn: async ({ pageParam }) => {
            const response = await getActivityLogApi(getApi()).getLogEntries({
                ...params,
                startIndex: pageParam,
                limit: pageSize,
            });
            return response.data;
        },
        initialPageParam: 0,
        getNextPageParam: (lastPage, _pages, lastPageParam) => {
            const next = lastPageParam + pageSize;
            return next < (lastPage.TotalRecordCount ?? 0) ? next : undefined;
        },
        ...getRetryConfig(),
        staleTime: 30 * 1000,
    });
}
