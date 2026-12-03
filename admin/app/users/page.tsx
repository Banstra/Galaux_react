'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PaginatedResponseDto, UserProfileDto, UserRole } from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { AdminTable } from '@/components/AdminTable';
import { RoleBadge } from '@/components/RoleBadge';
import { adminApi } from '@/lib/admin-api';

const roles = Object.values(UserRole);

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

export default function UsersPage() {
    const [users, setUsers] = useState<UserProfileDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<UserProfileDto | null>(null);
    const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
    const [displayName, setDisplayName] = useState('');
    const [profileInfo, setProfileInfo] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    useEffect(() => {
        let current = true;
        const load = async () => {
            try {
                const result = await adminApi.get<PaginatedResponseDto<UserProfileDto>>(
                    `/user?page=${page}&limit=${limit}`,
                );
                if (current) {
                    setUsers(result.data);
                    setTotal(result.total);
                }
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        void load();
        return () => { current = false; };
    }, [page]);

    const visibleUsers = useMemo(() => {
        const query = search.trim().toLowerCase();
        return query
            ? users.filter((user) =>
                  [user.username, user.displayName, user.email]
                      .filter(Boolean)
                      .some((value) => value!.toLowerCase().includes(query)),
              )
            : users;
    }, [search, users]);

    const startEditing = (user: UserProfileDto) => {
        setEditing(user);
        setSelectedRoles(user.roles ?? []);
        setDisplayName(user.displayName ?? '');
        setProfileInfo(user.profileInfo ?? '');
    };

    const saveUser = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!editing) return;

        setSaving(true);
        setError(null);
        try {
            const updatedProfile = await adminApi.patch<UserProfileDto>(
                `/admin/users/${editing.id}`,
                { displayName, profileInfo },
            );
            setUsers((current) =>
                current.map((user) => user.id === editing.id ? updatedProfile : user),
            );
            const updatedRoles = await adminApi.patch<UserProfileDto>(
                `/admin/users/${editing.id}/roles`,
                { roles: selectedRoles },
            );
            const updated = { ...updatedProfile, ...updatedRoles };
            setUsers((current) =>
                current.map((user) => (user.id === editing.id ? updated : user)),
            );
            setEditing(null);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSaving(false);
        }
    };

    const deleteUser = async (user: UserProfileDto) => {
        if (!window.confirm(`Удалить пользователя ${user.username}?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/admin/users/${user.id}`);
            setUsers((current) => current.filter((entry) => entry.id !== user.id));
            setTotal((current) => Math.max(0, current - 1));
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-white">Пользователи</h2>
                    <p className="mt-2 text-gray-400">
                        Управление профилями и множественными ролями · {total} аккаунтов
                    </p>
                </div>
                <input
                    type="search"
                    placeholder="Фильтр текущей страницы..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-72 rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-white outline-none focus:border-blue-500"
                />
            </header>

            {error && (
                <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">
                    {error}
                </p>
            )}

            {editing && (
                <form onSubmit={saveUser} className="space-y-5 rounded-xl border border-gray-800 bg-gray-900 p-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white">
                            Редактирование: {editing.username}
                        </h3>
                        <button type="button" onClick={() => setEditing(null)} className="text-gray-400 hover:text-white">
                            Закрыть
                        </button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="space-y-1 text-sm text-gray-400">
                            Отображаемое имя
                            <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" maxLength={50} />
                        </label>
                        <label className="space-y-1 text-sm text-gray-400">
                            Информация профиля
                            <input value={profileInfo} onChange={(event) => setProfileInfo(event.target.value)} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" maxLength={500} />
                        </label>
                    </div>
                    <fieldset>
                        <legend className="mb-2 text-sm text-gray-400">Роли</legend>
                        <div className="flex flex-wrap gap-3">
                            {roles.map((role) => (
                                <label key={role} className="flex items-center gap-2 rounded-lg bg-gray-800 px-3 py-2 text-sm text-gray-200">
                                    <input
                                        type="checkbox"
                                        checked={selectedRoles.includes(role)}
                                        onChange={(event) =>
                                            setSelectedRoles((current) =>
                                                event.target.checked
                                                    ? [...current, role]
                                                    : current.filter((item) => item !== role),
                                            )
                                        }
                                    />
                                    {role}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500 disabled:opacity-50">
                        {saving ? 'Сохранение...' : 'Сохранить'}
                    </button>
                </form>
            )}

            <AdminTable>
                    <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        <tr>
                            <th className="px-6 py-4">ID</th>
                            <th className="px-6 py-4">Пользователь</th>
                            <th className="px-6 py-4">Email</th>
                            <th className="px-6 py-4">Роли</th>
                            <th className="px-6 py-4">Баланс</th>
                            <th className="px-6 py-4">Статус</th>
                            <th className="px-6 py-4 text-right">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {loading ? (
                            <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-400">Загрузка пользователей...</td></tr>
                        ) : visibleUsers.length === 0 ? (
                            <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-500">Пользователи не найдены</td></tr>
                        ) : visibleUsers.map((user) => (
                            <tr key={user.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                                <td className="px-6 py-4 font-mono text-xs text-gray-500">#{user.id}</td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <EntityImage src={user.customs?.avatarUrl} name={user.displayName || user.username} shape="circle" size={38} />
                                        <div>
                                            <div className="font-medium text-white">{user.displayName || user.username}</div>
                                            {user.displayName && <div className="text-xs text-gray-500">@{user.username}</div>}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-400">{user.email}</td>
                                <td className="px-6 py-4"><div className="flex max-w-56 flex-wrap gap-1.5">{user.roles?.length ? user.roles.map((role) => <RoleBadge key={role} role={role} />) : <span className="text-gray-500">—</span>}</div></td>
                                <td className="px-6 py-4 tabular-nums text-gray-200">{user.balance} ₽</td>
                                <td className="px-6 py-4"><span className={`inline-flex items-center gap-2 text-xs ${user.isOnline ? 'text-emerald-300' : 'text-gray-500'}`}><span className={`h-1.5 w-1.5 rounded-full ${user.isOnline ? 'bg-emerald-400' : 'bg-gray-600'}`} />{user.isOnline ? 'В сети' : 'Оффлайн'}</span></td>
                                <td className="whitespace-nowrap px-6 py-4 text-right">
                                    <div className="inline-flex items-center gap-2">
                                        <Link href={`/users/${user.id}`} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-gray-200 transition-colors hover:border-gray-500 hover:bg-gray-700/70">Подробнее</Link>
                                        <button onClick={() => startEditing(user)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10">Изменить</button>
                                        <button onClick={() => void deleteUser(user)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10">Удалить</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
            </AdminTable>

            <div className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900 p-4">
                <button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current - 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Назад</button>
                <span className="text-sm text-gray-400">Страница {page} из {pageCount}</span>
                <button disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current + 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Вперёд</button>
            </div>
        </div>
    );
}
