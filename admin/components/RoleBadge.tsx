import { UserRole } from '@galaux/core-types';

const roleStyles: Record<UserRole, string> = {
    [UserRole.ADMIN]: 'border-red-500/25 bg-red-500/10 text-red-200',
    [UserRole.MODERATOR]: 'border-violet-500/25 bg-violet-500/10 text-violet-200',
    [UserRole.OWNER]: 'border-amber-500/25 bg-amber-500/10 text-amber-200',
    [UserRole.OPERATOR]: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-200',
    [UserRole.SUPPORT]: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200',
    [UserRole.PLAYER]: 'border-gray-600/50 bg-gray-800 text-gray-300',
};

export function RoleBadge({ role }: { role: UserRole }) {
    return (
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${roleStyles[role]}`}>
            {role}
        </span>
    );
}
