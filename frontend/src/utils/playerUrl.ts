export function buildPlayerUrl(itemId: string, backUrl?: string, startTicks?: number): string {
    const params = new URLSearchParams();
    if (backUrl) params.set('backUrl', backUrl);
    if (startTicks !== undefined && Number.isFinite(startTicks) && startTicks > 0) {
        params.set('startTicks', Math.floor(startTicks).toString());
    }
    const query = params.toString();
    return query ? `/play/${itemId}?${query}` : `/play/${itemId}`;
}
