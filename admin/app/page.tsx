'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdminDashboardDto } from '@galaux/core-types';
import { adminApi } from '@/lib/admin-api';

const cards: { key: keyof AdminDashboardDto; title: string; href: string; color: string }[] = [
    { key: 'users', title: 'Пользователи', href: '/users', color: 'text-blue-400' },
    { key: 'servers', title: 'Серверы', href: '/servers', color: 'text-green-400' },
    { key: 'transactions', title: 'Транзакции', href: '/transactions', color: 'text-purple-400' },
    { key: 'posts', title: 'Посты', href: '/posts', color: 'text-yellow-400' },
    { key: 'mods', title: 'Моды', href: '/mods', color: 'text-cyan-400' },
    { key: 'modpacks', title: 'Модпаки', href: '/modpacks', color: 'text-indigo-400' },
    { key: 'pendingComments', title: 'Комментарии на модерации', href: '/comments', color: 'text-orange-400' },
    { key: 'activeBans', title: 'Активные баны', href: '/bans', color: 'text-red-400' },
];

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить статистику';
}

export default function DashboardPage() {
    const [stats, setStats] = useState<AdminDashboardDto | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        adminApi.get<AdminDashboardDto>('/admin/dashboard')
            .then(setStats)
            .catch((requestError: unknown) => setError(messageOf(requestError)));
    }, []);

    return (
        <div className="mx-auto max-w-7xl space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-white">Обзор системы</h2>
                <p className="mt-2 text-gray-400">Актуальные показатели платформы Galaux.</p>
            </header>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <Link key={card.key} href={card.href} className="rounded-xl border border-gray-800 bg-gray-900 p-6 transition-colors hover:border-gray-600">
                        <h3 className="text-sm font-medium text-gray-400">{card.title}</h3>
                        <div className={`mt-4 text-3xl font-bold ${card.color}`}>
                            {stats ? stats[card.key].toLocaleString('ru-RU') : '—'}
                        </div>
                    </Link>
                ))}
            </div>
            {stats && (
                <section className="rounded-xl border border-gray-800 bg-gray-900 p-6">
                    <h3 className="mb-4 text-lg font-semibold text-white">Остальные показатели</h3>
                    <div className="flex flex-wrap gap-6 text-sm text-gray-400">
                        <span>Все комментарии: <strong className="text-white">{stats.comments}</strong></span>
                        <span>Все баны: <strong className="text-white">{stats.bans}</strong></span>
                    </div>
                </section>
            )}
        </div>
    );
}
