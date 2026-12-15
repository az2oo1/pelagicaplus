import SectionScroller from '@/components/SectionScroller';
import SeerrItem from '@/components/SeerrItem';
import { Skeleton } from '@/components/ui/skeleton';
import { useSeerrPersonCredits } from '@/hooks/api/useSeerrPersonCredits';
import { useCurrentUser } from '@/hooks/api/useCurrentUser';
import { useConfig } from '@/hooks/api/useConfig';
import type { SeerrResult } from '@/hooks/api/useSeerrSearch';
import { memo, useMemo } from 'react';
import type React from 'react';

interface SeerrPersonCreditsRowProps {
    title?: React.ReactNode;
    tmdbPersonId: string;
}

const skeletonItems = Array.from({ length: 5 }, (_, index) => (
    <div key={index} className="w-36 lg:w-44 2xl:w-52 shrink-0">
        <Skeleton className="w-36 h-54 lg:w-44 lg:h-64 2xl:w-52 2xl:h-80 rounded-md mb-2" />
        <Skeleton className="w-32 lg:w-40 2xl:w-48 h-4 mb-1" />
        <Skeleton className="w-20 lg:w-24 2xl:w-28 h-3" />
    </div>
));

const SeerrPersonCreditsRow: React.FC<SeerrPersonCreditsRowProps> = memo(
    ({ title, tmdbPersonId }) => {
        const { config } = useConfig();
        const { data: currentUser } = useCurrentUser();
        const { data: credits, isLoading } = useSeerrPersonCredits(
            config?.seerrUrl ? tmdbPersonId : undefined,
            currentUser?.Name || undefined
        );

        const itemElements = useMemo(() => {
            if (!credits) return [];

            const combined: SeerrResult[] = [...(credits.cast || []), ...(credits.crew || [])];

            const seen = new Set<string>();
            const unique = combined.filter((credit) => {
                if (credit.mediaType !== 'movie' && credit.mediaType !== 'tv') return false;
                const key = `${credit.mediaType}-${credit.id}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });

            unique.sort((a, b) => {
                const dateA = a.releaseDate || a.firstAirDate;
                const dateB = b.releaseDate || b.firstAirDate;
                if (!dateA && !dateB) return 0;
                if (!dateA) return 1;
                if (!dateB) return -1;
                return dateB.localeCompare(dateA);
            });

            return unique.slice(0, 30).map((credit) => (
                <div
                    key={`${credit.mediaType}-${credit.id}`}
                    className="w-36 lg:w-44 2xl:w-52 shrink-0"
                >
                    <SeerrItem item={credit} />
                </div>
            ));
        }, [credits]);

        if (!config?.seerrUrl) return null;

        if (isLoading) {
            return <SectionScroller title={title} items={skeletonItems} />;
        }

        if (itemElements.length === 0) {
            return null;
        }

        return <SectionScroller title={title} items={itemElements} />;
    }
);

SeerrPersonCreditsRow.displayName = 'SeerrPersonCreditsRow';

export default SeerrPersonCreditsRow;
