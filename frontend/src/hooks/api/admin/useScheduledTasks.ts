import { getApi } from '@/api/getApi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getScheduledTasksApi } from '@jellyfin/sdk/lib/utils/api/scheduled-tasks-api';
import type { TaskInfo } from '@jellyfin/sdk/lib/generated-client/models';
import { getServerUrl } from '@/utils/localstorageCredentials';
import { getRetryConfig } from '@/utils/authErrorHandler';

const tasksKey = () => ['admin', 'scheduledTasks', getServerUrl()];

const visible = (tasks: TaskInfo[]) => tasks.filter((task) => !task.IsHidden);

export function useScheduledTasks() {
    return useQuery({
        queryKey: tasksKey(),
        queryFn: async () => {
            const response = await getScheduledTasksApi(getApi()).getTasks({ isHidden: false });
            return visible(response.data);
        },
        ...getRetryConfig(),
        refetchInterval: (query) =>
            query.state.data?.some((task) => task.State === 'Running') ? 2000 : 15 * 1000,
    });
}

export function useStartTask() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (taskId: string) => {
            await getScheduledTasksApi(getApi()).startTask({ taskId });
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: tasksKey() });
        },
    });
}

export function useStopTask() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (taskId: string) => {
            await getScheduledTasksApi(getApi()).stopTask({ taskId });
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: tasksKey() });
        },
    });
}
