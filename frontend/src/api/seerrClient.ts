import { getQuickConnectApi } from '@jellyfin/sdk/lib/utils/api/quick-connect-api';
import { getApi } from './getApi';
import { withBasePath } from '@/utils/basePath';
import { getPassword, getServerUrl, getUsername } from '@/utils/localstorageCredentials';

let inFlightQuickConnectLogin: Promise<boolean> | null = null;
let quickConnectAttemptedForServer: string | null = null;

function buildSeerrUrl(path: string): string {
    const normalizedPath = path.startsWith('/api/seerr')
        ? path
        : `/api/seerr${path.startsWith('/') ? path : `/${path}`}`;
    const url = new URL(withBasePath(normalizedPath), window.location.origin);
    const serverUrl = getServerUrl();
    if (serverUrl && !url.searchParams.has('jellyfin_url')) {
        url.searchParams.set('jellyfin_url', serverUrl);
    }
    return url.toString();
}

export async function isSeerrQuickConnectSupported(server?: string | null): Promise<boolean> {
    const serverUrl = server ?? getServerUrl();
    if (!serverUrl) return false;

    try {
        const res = await fetch(buildSeerrUrl('/api/seerr/quickconnect/supported'), {
            credentials: 'include',
        });
        if (!res.ok) return false;
        const data = (await res.json()) as { supported?: boolean };
        return data.supported === true;
    } catch {
        return false;
    }
}

export async function loginToSeerrWithQuickConnect(): Promise<boolean> {
    if (inFlightQuickConnectLogin) {
        return inFlightQuickConnectLogin;
    }

    inFlightQuickConnectLogin = (async () => {
        try {
            const supported = await isSeerrQuickConnectSupported();
            if (!supported) return false;

            const initRes = await fetch(buildSeerrUrl('/api/seerr/quickconnect/initiate'), {
                method: 'POST',
                credentials: 'include',
            });
            if (!initRes.ok) return false;

            const { code, secret } = (await initRes.json()) as {
                code?: string;
                secret?: string;
            };
            if (!code || !secret) return false;

            await getQuickConnectApi(getApi()).authorizeQuickConnect({ code });

            const authRes = await fetch(buildSeerrUrl('/api/seerr/quickconnect/authenticate'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ secret }),
            });
            return authRes.ok;
        } catch (error) {
            console.warn('Seerr Quick Connect auto-login failed:', error);
            return false;
        } finally {
            inFlightQuickConnectLogin = null;
        }
    })();

    return inFlightQuickConnectLogin;
}

export interface SeerrRequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    username?: string;
    autoQuickConnect?: boolean;
}

export async function seerrFetch(
    path: string,
    options: SeerrRequestOptions = {}
): Promise<Response> {
    const { method = 'GET', body, username, autoQuickConnect = true } = options;
    const resolvedUsername = username || getUsername() || '';
    const resolvedPassword = getPassword() || '';

    const doFetch = () => {
        const headers: Record<string, string> = {};
        if (resolvedUsername) headers['X-Seerr-Username'] = resolvedUsername;
        if (resolvedPassword) headers['X-Seerr-Password'] = resolvedPassword;
        if (body !== undefined) headers['Content-Type'] = 'application/json';

        return fetch(buildSeerrUrl(path), {
            method,
            headers,
            credentials: 'include',
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    };

    const res = await doFetch();
    const serverUrl = getServerUrl() || '';

    if (
        (res.status === 401 || res.status === 403) &&
        autoQuickConnect &&
        quickConnectAttemptedForServer !== serverUrl
    ) {
        quickConnectAttemptedForServer = serverUrl;
        const ok = await loginToSeerrWithQuickConnect();
        if (ok) {
            return doFetch();
        }
    }

    return res;
}
