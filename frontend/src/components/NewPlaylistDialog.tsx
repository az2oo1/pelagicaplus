import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreatePlaylist } from '@/hooks/api/playlist/useCreatePlaylist';
import { useCurrentUser } from '@/hooks/api/useCurrentUser';
import type { PlaylistMediaType } from '@/utils/playlistMediaType';
import { toast } from 'sonner';

interface NewPlaylistDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mediaType: PlaylistMediaType;
    initialItemIds?: string[];
}

export function NewPlaylistDialog({
    open,
    onOpenChange,
    mediaType,
    initialItemIds,
}: NewPlaylistDialogProps) {
    const { t } = useTranslation('item');
    const [name, setName] = useState('');
    const { data: currentUser } = useCurrentUser();
    const createPlaylist = useCreatePlaylist();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;

        try {
            await createPlaylist.mutateAsync({
                name: trimmed,
                userId: currentUser?.Id,
                mediaType,
                ids: initialItemIds,
            });
            toast.success(t('create_playlist'));
            setName('');
            onOpenChange(false);
        } catch (error) {
            console.error('Error creating playlist:', error);
            toast.error('Failed to create playlist');
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('create_playlist')}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="new-playlist-name">{t('playlist_name')}</Label>
                        <Input
                            id="new-playlist-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('playlist_name')}
                            autoFocus
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            {t('cancel')}
                        </Button>
                        <Button type="submit" disabled={!name.trim() || createPlaylist.isPending}>
                            {createPlaylist.isPending ? t('saving') : t('create')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
