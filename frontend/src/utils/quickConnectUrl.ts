import { getServerUrl } from '@/utils/localstorageCredentials';

export function getQuickConnectUrl(code: string | null | undefined): string | null {
    if (!code) return null;

    const server = getServerUrl();
    if (!server) return null;

    const url = new URL(server);
    const trimmedPath = url.pathname.replace(/\/+$/, '');
    url.pathname = `${trimmedPath}/web/`;
    url.hash = `/quickconnect?code=${encodeURIComponent(code)}`;

    return url.toString();
}
