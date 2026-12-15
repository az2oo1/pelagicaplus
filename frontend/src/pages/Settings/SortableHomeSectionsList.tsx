import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Trash2, Edit, GripVertical } from 'lucide-react';
import type { HomeScreenSection } from '@/hooks/api/useConfig';
import { cn } from '@/lib/utils';
import {
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    SortableContext,
    arrayMove,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

let nextSectionUid = 0;
const generateSectionId = () => `section-${++nextSectionUid}-${Math.random().toString(36).slice(2, 8)}`;

const SortableSectionRow = ({
    id,
    section,
    onToggleEnabled,
    onEdit,
    onDelete,
}: {
    id: string;
    section: HomeScreenSection;
    onToggleEnabled: (checked: boolean) => void;
    onEdit: () => void;
    onDelete: () => void;
}) => {
    const { t } = useTranslation('settings');
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    const typeLabel = t(`section_type_${section.type}`);

    return (
        <li
            ref={setNodeRef}
            style={style}
            className={cn(
                'flex items-center gap-2 rounded-lg border p-3 bg-background/60',
                isDragging && 'relative z-10 opacity-70 shadow-lg'
            )}
        >
            <button
                type="button"
                className="self-stretch flex items-center px-1.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
                aria-label={t('reorder_section', 'Reorder section')}
                {...attributes}
                {...listeners}
            >
                <GripVertical className="h-4 w-4" />
            </button>
            <div className="flex flex-col flex-1 min-w-0">
                <span className="font-semibold truncate">
                    {section.title || typeLabel || section.type}
                </span>
                <span className="text-sm text-muted-foreground truncate">{typeLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
                <Switch
                    checked={section.enabled !== false}
                    onCheckedChange={onToggleEnabled}
                    className="mr-1"
                />
                <Button onClick={onEdit} variant="ghost" size="sm">
                    <Edit className="h-4 w-4" />
                </Button>
                <Button
                    onClick={onDelete}
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                >
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        </li>
    );
};

interface SortableHomeSectionsListProps {
    sections: HomeScreenSection[];
    onChange: (sections: HomeScreenSection[]) => void;
    onEdit: (index: number) => void;
}

export const SortableHomeSectionsList = ({
    sections,
    onChange,
    onEdit,
}: SortableHomeSectionsListProps) => {
    const [sectionIds, setSectionIds] = useState<string[]>(() => sections.map(generateSectionId));

    if (sectionIds.length !== sections.length) {
        if (sectionIds.length < sections.length) {
            const extra = Array.from(
                { length: sections.length - sectionIds.length },
                generateSectionId
            );
            setSectionIds([...sectionIds, ...extra]);
        } else {
            setSectionIds(sectionIds.slice(0, sections.length));
        }
    }

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        const oldIndex = sectionIds.indexOf(active.id as string);
        const newIndex = sectionIds.indexOf(over.id as string);
        if (oldIndex === -1 || newIndex === -1) return;
        onChange(arrayMove(sections, oldIndex, newIndex));
        setSectionIds(arrayMove(sectionIds, oldIndex, newIndex));
    };

    return (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
                <ul className="space-y-3">
                    {sections.map((section, index) => (
                        <SortableSectionRow
                            key={sectionIds[index] ?? index}
                            id={sectionIds[index] ?? String(index)}
                            section={section}
                            onToggleEnabled={(checked) => {
                                const updated = [...sections];
                                updated[index] = {
                                    ...updated[index],
                                    enabled: checked,
                                };
                                onChange(updated);
                            }}
                            onEdit={() => onEdit(index)}
                            onDelete={() => {
                                onChange(sections.filter((_, i) => i !== index));
                                setSectionIds(sectionIds.filter((_, i) => i !== index));
                            }}
                        />
                    ))}
                </ul>
            </SortableContext>
        </DndContext>
    );
};
