'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Navigation() {
    const pathname = usePathname();

    const navItems = [
        { name: 'Дашборд', href: '/' },
        { name: 'Пользователи', href: '/users' },
        { name: 'Серверы', href: '/servers' },
        { name: 'Версии Minecraft', href: '/minecraft-versions' },
        { name: 'Моды', href: '/mods' },
        { name: 'Модпаки', href: '/modpacks' },
        { name: 'Посты', href: '/posts' },
        { name: 'Комментарии', href: '/comments' },
        { name: 'Баны', href: '/bans' },
        { name: 'Транзакции', href: '/transactions' },
        { name: 'Журнал аудита', href: '/logs' },
    ];

    return (
        <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item) => {
                const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`block px-4 py-2.5 rounded-lg transition-colors ${
                            isActive
                                ? 'bg-blue-600 text-white font-medium'
                                : 'hover:bg-gray-800 text-gray-300 hover:text-white'
                        }`}
                    >
                        {item.name}
                    </Link>
                );
            })}
        </nav>
    );
}
