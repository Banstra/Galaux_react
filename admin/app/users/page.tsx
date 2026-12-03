'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@galaux/shared-ui';
import { UserProfileDto, UserRole } from '@galaux/core-types';

export default function UsersPage() {
    const [users, setUsers] = useState<UserProfileDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [limit] = useState(20);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadUsers = async (currentPage: number, searchQuery: string) => {
        setLoading(true);
        setError(null);
        try {
            const url = `/user?page=${currentPage}&limit=${limit}${searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : ''}`;

            const response = await api.get<{ data: UserProfileDto[]; total: number }>(url);

            setUsers(response.data || []);
            setTotal(response.total || 0);
        } catch (err: any) {
            setError(err.message || 'Ошибка загрузки пользователей');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            loadUsers(page, search);
        }, 300);
        return () => clearTimeout(timer);
    }, [page, search]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value);
        setPage(1);
    };

    const totalPages = Math.ceil(total / limit);

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <header className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-white">Пользователи</h2>
                    <p className="text-gray-400 mt-2">Управление аккаунтами игроков (Всего: {total}).</p>
                </div>
                <input
                    type="text"
                    placeholder="Поиск по нику или email..."
                    value={search}
                    onChange={handleSearchChange}
                    className="bg-gray-900 border border-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-blue-500 w-64"
                />
            </header>

            {error && (
                <div className="bg-red-900/30 border border-red-800 text-red-400 p-4 rounded-xl">
                    {error}
                </div>
            )}

            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm text-gray-300">
                    <thead className="bg-gray-800 text-xs uppercase text-gray-400">
                    <tr>
                        <th className="px-6 py-3">ID</th>
                        <th className="px-6 py-3">Никнейм</th>
                        <th className="px-6 py-3">Email</th>
                        <th className="px-6 py-3">Роль</th>
                        <th className="px-6 py-3">Баланс</th>
                        <th className="px-6 py-3">Статус</th>
                        <th className="px-6 py-3">Действия</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                    {loading ? (
                        <tr>
                            <td colSpan={7} className="px-6 py-8 text-center text-gray-400">
                                Загрузка...
                            </td>
                        </tr>
                    ) : users.length === 0 ? (
                        <tr>
                            <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                                Пользователи не найдены
                            </td>
                        </tr>
                    ) : (
                        users.map((user) => {
                            const roles = user.roles || [];
                            const roleClass = roles.includes(UserRole.ADMIN)
                                ? 'bg-red-900/30 text-red-400'
                                : roles.includes(UserRole.MODERATOR)
                                    ? 'bg-blue-900/30 text-blue-400'
                                    : 'bg-gray-800 text-gray-300';
                            return (
                            <tr key={user.id} className="hover:bg-gray-800/50 transition-colors">
                                <td className="px-6 py-4 font-mono text-gray-500">{user.id}</td>
                                <td className="px-6 py-4 font-medium text-white">{user.username}</td>
                                <td className="px-6 py-4">{user.email}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${roleClass}`}>
                                        {roles.join(', ') || 'Нет ролей'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 font-mono">{user.balance} ₽</td>
                                <td className="px-6 py-4">
                                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${user.isOnline ? 'bg-green-500' : 'bg-gray-600'}`} />
                                    <span className="ml-2 text-xs">{user.isOnline ? 'В сети' : 'Оффлайн'}</span>
                                </td>
                                <td className="px-6 py-4">
                                    <Link
                                        href={`/users/${user.id}`}
                                        className="text-blue-400 hover:text-blue-300 font-medium text-xs bg-blue-900/20 px-3 py-1.5 rounded"
                                    >
                                        Подробнее
                                    </Link>
                                </td>
                            </tr>
                            );
                        })
                    )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="flex justify-between items-center bg-gray-900 border border-gray-800 p-4 rounded-xl">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 bg-gray-800 text-white rounded-lg disabled:opacity-50 hover:bg-gray-700 transition-colors"
                    >
                        Назад
                    </button>
                    <span className="text-gray-400 text-sm">
                        Страница <span className="text-white font-medium">{page}</span> из {totalPages}
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 bg-gray-800 text-white rounded-lg disabled:opacity-50 hover:bg-gray-700 transition-colors"
                    >
                        Вперед
                    </button>
                </div>
            )}
        </div>
    );
}