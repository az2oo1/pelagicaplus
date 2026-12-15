import { useState } from 'react';
import { Earth } from 'lucide-react';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models';
import { Button } from '@/components/ui/button';
import { useConfig } from '@/hooks/api/useConfig';
import type { SeerrResult } from '@/hooks/api/useSeerrSearch';
import SeerrInfoDialog from './SeerrInfoDialog';
import SeerrRequestDialog from './SeerrRequestDialog';

interface SeerrItemButtonProps {
    item: BaseItemDto;
}

export default function SeerrItemButton({ item }: SeerrItemButtonProps) {
    const { config } = useConfig();
    const [isInfoOpen, setIsInfoOpen] = useState(false);
    const [isRequestOpen, setIsRequestOpen] = useState(false);

    const tmdbId = item.ProviderIds?.Tmdb ? Number(item.ProviderIds.Tmdb) : NaN;
    if (!config?.seerrUrl || !Number.isFinite(tmdbId)) return null;

    const mediaType: 'movie' | 'tv' | null =
        item.Type === 'Movie' ? 'movie' : item.Type === 'Series' ? 'tv' : null;
    if (!mediaType) return null;

    const seerrItem: SeerrResult = {
        id: tmdbId,
        mediaType,
        title: mediaType === 'movie' ? item.Name || undefined : undefined,
        name: mediaType === 'tv' ? item.Name || undefined : undefined,
        overview: item.Overview || undefined,
        releaseDate: mediaType === 'movie' ? item.PremiereDate || undefined : undefined,
        firstAirDate: mediaType === 'tv' ? item.PremiereDate || undefined : undefined,
    };

    return (
        <>
            <Button
                variant="outline"
                size="icon"
                title="View / Request on Seerr"
                onClick={() => setIsInfoOpen(true)}
            >
                <Earth className="h-4 w-4" />
            </Button>

            <SeerrInfoDialog
                item={seerrItem}
                open={isInfoOpen}
                onOpenChange={setIsInfoOpen}
                onRequestOpen={() => {
                    setIsInfoOpen(false);
                    setIsRequestOpen(true);
                }}
            />

            <SeerrRequestDialog
                item={seerrItem}
                open={isRequestOpen}
                onOpenChange={setIsRequestOpen}
            />
        </>
    );
}
