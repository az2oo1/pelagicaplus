import type { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models';
import { Clapperboard, Disc, Folder, MicVocal, MonitorPlay, Music } from 'lucide-react';

const JellyfinItemKindIcon = ({
    kind,
    className,
}: {
    kind: BaseItemKind | undefined;
    className?: string;
}) => {
    switch (kind) {
        case 'Movie':
            return <Clapperboard className={className} />;
        case 'Series':
            return <MonitorPlay className={className} />;
        case 'MusicAlbum':
            return <Disc className={className} />;
        case 'Audio':
            return <Music className={className} />;
        case 'MusicArtist':
            return <MicVocal className={className} />;
        default:
            return <Folder className={className} />;
    }
};

export default JellyfinItemKindIcon;
