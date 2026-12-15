import {
    Activity,
    ClockArrowUp,
    Folders,
    LayoutDashboard,
    LayoutGrid,
    Link2,
    MonitorPlay,
    MonitorSmartphone,
    Paintbrush,
    Palette,
    PlayCircle,
    Settings,
    SlidersHorizontal,
    Tv,
    Users,
    type LucideIcon,
} from 'lucide-react';

export interface AdminNavItem {
    to: string;
    labelKey: string;
    icon: LucideIcon;
    end?: boolean;
}

export interface AdminNavGroup {
    labelKey?: string;
    items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
    {
        items: [{ to: '/admin', labelKey: 'dashboard', icon: LayoutDashboard, end: true }],
    },
    {
        labelKey: 'category_monitoring',
        items: [
            { to: '/admin/sessions', labelKey: 'sessions', icon: MonitorPlay },
            { to: '/admin/activity', labelKey: 'activity', icon: Activity },
            { to: '/admin/devices', labelKey: 'devices', icon: MonitorSmartphone },
        ],
    },
    {
        labelKey: 'category_server',
        items: [
            { to: '/admin/general', labelKey: 'general', icon: Settings },
            { to: '/admin/users', labelKey: 'users', icon: Users },
            { to: '/admin/libraries', labelKey: 'libraries', icon: Folders },
            { to: '/admin/playback', labelKey: 'playback', icon: PlayCircle },
            { to: '/admin/livetv', labelKey: 'livetv', icon: Tv },
            { to: '/admin/tasks', labelKey: 'scheduled_tasks', icon: ClockArrowUp },
        ],
    },
    {
        labelKey: 'category_pelagica',
        items: [
            { to: '/settings?tab=general', labelKey: 'pelagica_general', icon: Settings },
            { to: '/settings?tab=homesections', labelKey: 'pelagica_homesections', icon: LayoutGrid },
            { to: '/settings?tab=itempage', labelKey: 'pelagica_itempage', icon: SlidersHorizontal },
            { to: '/settings?tab=branding', labelKey: 'pelagica_branding', icon: Paintbrush },
            { to: '/settings?tab=themes', labelKey: 'pelagica_themes', icon: Palette },
            { to: '/settings?tab=links', labelKey: 'pelagica_links', icon: Link2 },
        ],
    },
];
