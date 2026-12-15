interface FlagIconProps {
    countryCode: string;
    className?: string;
}

export const FlagIcon = ({
    countryCode,
    className = 'inline h-4 w-6 shrink-0 rounded-[2px] overflow-hidden',
}: FlagIconProps) => {
    const code = countryCode.toLowerCase();

    switch (code) {
        case 'us':
            return (
                <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
                    <rect width="24" height="16" fill="#fff" />
                    <path
                        fill="#b22234"
                        d="M0 0h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.47h24V16H0z"
                    />
                    <rect width="10.5" height="8.62" fill="#3c3b6e" />
                </svg>
            );
        case 'de':
            return (
                <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
                    <rect width="24" height="5.33" fill="#000" />
                    <rect y="5.33" width="24" height="5.34" fill="#dd0000" />
                    <rect y="10.67" width="24" height="5.33" fill="#ffce00" />
                </svg>
            );
        case 'se':
            return (
                <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
                    <rect width="24" height="16" fill="#006aa7" />
                    <rect x="7" width="3.2" height="16" fill="#fecc00" />
                    <rect y="6.4" width="24" height="3.2" fill="#fecc00" />
                </svg>
            );
        case 'fr':
            return (
                <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
                    <rect width="8" height="16" fill="#002395" />
                    <rect x="8" width="8" height="16" fill="#fff" />
                    <rect x="16" width="8" height="16" fill="#ed2939" />
                </svg>
            );
        case 'pt':
            return (
                <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
                    <rect width="9.6" height="16" fill="#006600" />
                    <rect x="9.6" width="14.4" height="16" fill="#ff0000" />
                    <circle cx="9.6" cy="8" r="2.8" fill="#ffff00" />
                </svg>
            );
        case 'jp':
            return (
                <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
                    <rect width="24" height="16" fill="#fff" />
                    <circle cx="12" cy="8" r="4.5" fill="#bc002d" />
                </svg>
            );
        default:
            return (
                <span className="inline-flex h-4 w-6 items-center justify-center rounded-[2px] bg-muted text-[10px] font-medium uppercase">
                    {code}
                </span>
            );
    }
};
