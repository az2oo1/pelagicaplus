import { getSessionApi } from '@jellyfin/sdk/lib/utils/api/session-api';
import { getItemsApi } from '@jellyfin/sdk/lib/utils/api/items-api';
import type {
    BaseItemDto,
    GeneralCommand,
    GeneralCommandType,
    MediaType,
    PlayRequest,
    PlaystateRequest,
} from '@jellyfin/sdk/lib/generated-client/models';
import { getApi } from './getApi';
import { getUserId } from '@/utils/localstorageCredentials';

const AUDIO_ITEM_TYPES = new Set(['Audio', 'AudioBook']);

const VIDEO_ITEM_TYPES = new Set([
    'Movie',
    'Episode',
    'Video',
    'MusicVideo',
    'TvChannel',
    'Trailer',
    'Program',
    'Recording',
]);

export interface RemoteControlHandlers {
    onPlay?: (request: PlayRequest) => void;
    onPlaystate?: (request: PlaystateRequest) => void;
    onGeneralCommand?: (command: GeneralCommand) => void;
}

interface JellyfinWebSocketMessage {
    MessageType?: string;
    Data?: unknown;
}

/**
 * Tells the server what this client can do, so it shows up as a controllable
 * session (the cast/remote-control menu) in other Jellyfin clients.
 */
export async function reportClientCapabilities(options: {
    playableMediaTypes: MediaType[];
    supportedCommands: GeneralCommandType[];
}) {
    const sessionApi = getSessionApi(getApi());
    await sessionApi.postFullCapabilities({
        clientCapabilitiesDto: {
            PlayableMediaTypes: options.playableMediaTypes,
            SupportedCommands: options.supportedCommands,
            SupportsMediaControl: true,
            SupportsPersistentIdentifier: true,
        },
    });
}

function buildWebSocketUrl(): string {
    const api = getApi();
    const url = new URL(api.basePath);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    const trimmedPath = url.pathname.replace(/\/+$/, '');
    url.pathname = `${trimmedPath}/socket`;
    url.searchParams.set('api_key', api.accessToken);
    url.searchParams.set('deviceId', api.deviceInfo.id);
    return url.toString();
}

export function subscribeToRemoteControl(handlers: RemoteControlHandlers): () => void {
    let socket: WebSocket | null = null;
    let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectDelayMs = 2000;
    let disposed = false;

    const clearKeepAlive = () => {
        if (keepAliveTimer !== null) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
        }
    };

    const sendKeepAlive = () => {
        if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ MessageType: 'KeepAlive' }));
        }
    };

    const connect = () => {
        if (disposed) return;

        let wsUrl: string;
        try {
            wsUrl = buildWebSocketUrl();
        } catch (error) {
            console.error('Failed to build Jellyfin WebSocket URL:', error);
            return;
        }

        const ws = new WebSocket(wsUrl);
        socket = ws;

        ws.onopen = () => {
            reconnectDelayMs = 2000;
        };

        ws.onmessage = (event) => {
            if (typeof event.data !== 'string') return;
            let message: JellyfinWebSocketMessage;
            try {
                message = JSON.parse(event.data) as JellyfinWebSocketMessage;
            } catch {
                return;
            }

            switch (message.MessageType) {
                case 'ForceKeepAlive': {
                    sendKeepAlive();
                    clearKeepAlive();
                    const timeoutSeconds =
                        typeof message.Data === 'number' && Number.isFinite(message.Data)
                            ? message.Data
                            : 60;
                    const intervalMs = Math.max(5000, Math.floor((timeoutSeconds * 1000) / 2));
                    keepAliveTimer = setInterval(sendKeepAlive, intervalMs);
                    break;
                }
                case 'Play':
                    if (message.Data) {
                        handlers.onPlay?.(message.Data as PlayRequest);
                    }
                    break;
                case 'Playstate':
                    if (message.Data) {
                        handlers.onPlaystate?.(message.Data as PlaystateRequest);
                    }
                    break;
                case 'GeneralCommand':
                    if (message.Data) {
                        handlers.onGeneralCommand?.(message.Data as GeneralCommand);
                    }
                    break;
            }
        };

        ws.onclose = () => {
            clearKeepAlive();
            if (socket === ws) {
                socket = null;
            }
            if (!disposed) {
                const delay = reconnectDelayMs;
                reconnectDelayMs = Math.min(reconnectDelayMs * 2, 30_000);
                reconnectTimer = setTimeout(connect, delay);
            }
        };

        ws.onerror = () => {
            // Browser fires onclose immediately after onerror; reconnect is handled there.
        };
    };

    connect();

    return () => {
        disposed = true;
        clearKeepAlive();
        if (reconnectTimer !== null) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
        if (socket) {
            socket.close();
            socket = null;
        }
    };
}

export type ResolvedRemotePlayItems =
    | { kind: 'video'; items: BaseItemDto[] }
    | { kind: 'audio'; items: BaseItemDto[] }
    | { kind: 'none' };

export async function resolveRemotePlayItems(itemIds: string[]): Promise<ResolvedRemotePlayItems> {
    if (itemIds.length === 0) return { kind: 'none' };

    const itemsApi = getItemsApi(getApi());
    const userId = getUserId() ?? undefined;
    const { data } = await itemsApi.getItems({ userId, ids: itemIds });

    const byId = new Map((data.Items ?? []).map((item) => [item.Id, item]));
    let items = itemIds.map((id) => byId.get(id)).filter((item): item is BaseItemDto => !!item);

    if (items.length === 1 && items[0].IsFolder && items[0].Id) {
        const parent = items[0];
        const { data: children } = await itemsApi.getItems({
            userId,
            parentId: parent.Id,
            recursive: true,
            mediaTypes: ['Audio', 'Video'],
            sortBy:
                parent.Type === 'Playlist'
                    ? ['Default']
                    : ['ParentIndexNumber', 'IndexNumber', 'SortName'],
            sortOrder: ['Ascending'],
        });
        items = children.Items ?? [];
    }

    if (items.length === 0) return { kind: 'none' };

    const first = items[0];
    if (first.Type && AUDIO_ITEM_TYPES.has(first.Type)) {
        return {
            kind: 'audio',
            items: items.filter((item) => item.Type && AUDIO_ITEM_TYPES.has(item.Type)),
        };
    }
    if ((first.Type && VIDEO_ITEM_TYPES.has(first.Type)) || first.MediaType === 'Video') {
        return { kind: 'video', items };
    }

    return { kind: 'none' };
}
