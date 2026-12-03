import type { SelectHTMLAttributes } from 'react';

interface AdminSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    compact?: boolean;
}

export function AdminSelect({
    children,
    className = '',
    compact = false,
    ...props
}: AdminSelectProps) {
    const sizeClasses = compact
        ? 'min-w-36 px-3 py-2 text-xs'
        : 'min-w-48 px-4 py-2.5 text-sm';

    return (
        <div className="relative inline-flex">
            <select
                {...props}
                style={{ colorScheme: 'dark', ...props.style }}
                className={`w-full appearance-none rounded-xl border border-gray-700/80 bg-gray-900 text-gray-100 shadow-sm outline-none transition-colors hover:border-gray-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${sizeClasses} pr-10 ${className}`}
            >
                {children}
            </select>
            <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
            >
                <path
                    fillRule="evenodd"
                    d="M5.22 7.47a.75.75 0 0 1 1.06 0L10 11.19l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.53a.75.75 0 0 1 0-1.06Z"
                    clipRule="evenodd"
                />
            </svg>
        </div>
    );
}
