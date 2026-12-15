import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getPlaylistsApi } from '@jellyfin/sdk/lib/utils/api/playlists-api';
import type { MediaType } from '@jellyfin/sdk/lib/generated-client/models';
import { getApi } from '@/api/getApi';

interface CreatePlaylistInput {
    name: string;
    userId?: string;
    mediaType?: MediaType;
    ids?: string[];
}

export function useCreatePlaylist() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ name, userId, mediaType, ids }: CreatePlaylistInput) => {
            const api = getApi();
            const playlistsApi = getPlaylistsApi(api);

            const response = await playlistsApi.createPlaylist({
                createPlaylistDto: {
                    Name: name,
                    UserId: userId,
                    MediaType: mediaType,
                    Ids: ids,
                },
            });

            return response.data;
        },
        onSuccess: (_, { userId }) => {
            queryClient.invalidateQueries({
                queryKey: ['playlists', userId],
            });
            queryClient.invalidateQueries({
                queryKey: ['playlistPresence'],
            });
        },
    });
}
