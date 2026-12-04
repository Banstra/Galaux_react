import type { ReactNode } from 'react';

export function AdminTable({
    children,
    tableClassName,
}: {
    children: ReactNode;
    tableClassName?: string;
}) {
    return (
        <div className="admin-table-scrollbar overflow-x-auto rounded-2xl border border-gray-800/80 bg-gray-900/80 shadow-lg shadow-black/20">
            <table className={`w-full ${tableClassName ?? 'min-w-[1000px]'} whitespace-nowrap border-collapse text-left text-sm text-gray-300`}>
                {children}
            </table>
        </div>
    );
}
