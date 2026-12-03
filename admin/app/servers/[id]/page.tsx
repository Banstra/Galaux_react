'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
    ServerAssignableUserDto,
    ServerDto,
    ServerMemberDto,
    ServerOwnerRole,
} from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { AdminSelect } from '@/components/AdminSelect';
import { adminApi } from '@/lib/admin-api';

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить сервер';
}

export default function ServerDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const [server, setServer] = useState<ServerDto | null>(null);
    const [memberSearch, setMemberSearch] = useState('');
    const [memberResults, setMemberResults] = useState<ServerAssignableUserDto[]>([]);
    const [selectedMember, setSelectedMember] = useState<ServerAssignableUserDto | null>(null);
    const [memberRole, setMemberRole] = useState<ServerOwnerRole>(ServerOwnerRole.MODERATOR);
    const [loading, setLoading] = useState(true);
    const [savingMember, setSavingMember] = useState(false);
    const [savingShop, setSavingShop] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        const loadServer = async () => {
            try {
                const result = await adminApi.get<ServerDto>(`/server/${id}`);
                if (current) setServer(result);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        void loadServer();
        return () => { current = false; };
    }, [id]);

    useEffect(() => {
        const query = memberSearch.trim();
        if (query.length < 2) {
            return;
        }

        let current = true;
        const timer = window.setTimeout(async () => {
            try {
                const users = await adminApi.get<ServerAssignableUserDto[]>(
                    `/admin/server-users/search?q=${encodeURIComponent(query)}`,
                );
                if (current) setMemberResults(users);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            }
        }, 250);
        return () => {
            current = false;
            window.clearTimeout(timer);
        };
    }, [memberSearch]);

    const addMember = async () => {
        if (!selectedMember) return;
        setSavingMember(true);
        setError(null);
        try {
            const updated = await adminApi.post<ServerDto>(`/server/${id}/members`, {
                userId: selectedMember.id,
                role: memberRole,
            });
            setServer(updated);
            if (memberRole === ServerOwnerRole.OWNER) {
                setMemberRole(ServerOwnerRole.MODERATOR);
            }
            setMemberSearch('');
            setSelectedMember(null);
            setMemberResults([]);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSavingMember(false);
        }
    };

    const removeMember = async (member: ServerMemberDto) => {
        if (!window.confirm(`Убрать ${member.user.displayName || member.user.username} из команды сервера?`)) return;
        setError(null);
        try {
            const updated = await adminApi.delete<ServerDto>(
                `/server/${id}/members/${member.user.id}`,
            );
            setServer(updated);
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const addShop = async () => {
        setSavingShop(true);
        setError(null);
        try {
            const updated = await adminApi.post<ServerDto>(`/server/${id}/shop`, {});
            setServer(updated);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSavingShop(false);
        }
    };

    const toggleShop = async (isActive: boolean) => {
        setError(null);
        try {
            const updated = await adminApi.patch<ServerDto>(
                `/server/${id}/shop`,
                { isActive: !isActive },
            );
            setServer(updated);
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const hasOwner = server?.members.some((member) => member.role === ServerOwnerRole.OWNER) ?? false;
    const shop = server?.shop ?? null;

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <Link href="/servers" className="inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">← К серверам</Link>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {loading ? (
                <div className="rounded-2xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">Загрузка сервера...</div>
            ) : server ? (
                <>
                    <header className="rounded-2xl border border-gray-800 bg-gray-900/80 p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">Сервер #{server.id}</p>
                                <h1 className="mt-2 text-3xl font-bold text-white">{server.name}</h1>
                                <p className="mt-2 font-mono text-gray-400">{server.ip}</p>
                            </div>
                            <span className={`rounded-full border px-3 py-1.5 text-sm ${server.status.toLowerCase() === 'online' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>{server.status}</span>
                        </div>
                        {server.description && <p className="mt-5 max-w-3xl whitespace-pre-wrap border-t border-gray-800 pt-4 leading-6 text-gray-300">{server.description}</p>}
                    </header>

                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5"><p className="text-xs text-gray-500">Игроки онлайн</p><p className="mt-2 text-2xl font-semibold text-white">{server.onlinePlayers}{server.maxPlayers !== null && <span className="text-base text-gray-500"> / {server.maxPlayers}</span>}</p></div>
                        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5"><p className="text-xs text-gray-500">Whitelist</p><p className="mt-2 text-lg font-medium text-white">{server.isWhitelist ? 'Включён' : 'Выключен'}</p></div>
                        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5"><p className="text-xs text-gray-500">В команде</p><p className="mt-2 text-2xl font-semibold text-white">{server.members.length}</p></div>
                        <div className="rounded-xl border border-gray-800 bg-gray-900 p-5"><p className="text-xs text-gray-500">Minecraft</p><p className="mt-2 text-lg font-medium text-white">{server.mcVersion?.releaseVersion || server.mcVersion?.name || '—'}</p>{server.mcVersion?.downloadLink && <a href={server.mcVersion.downloadLink} target="_blank" rel="noreferrer" className="mt-1 block text-xs text-blue-300 hover:text-blue-200">Скачать версию</a>}</div>
                    </section>

                    {server.modpack && (
                        <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5">
                            <div className="flex items-center gap-4">
                                <EntityImage src={server.modpack.iconUrl} name={server.modpack.name} size={64} />
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Установленная сборка</p>
                                    <Link href={`/modpacks/${server.modpack.id}`} className="mt-1 block text-lg font-semibold text-white hover:text-blue-300">{server.modpack.name}</Link>
                                    <p className="mt-1 text-sm text-gray-400">Minecraft {server.modpack.mcVersion} · версия {server.modpack.version} · {server.modpack.modsCount} модов</p>
                                </div>
                            </div>
                        </section>
                    )}

                    <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <h2 className="font-semibold text-white">Команда сервера</h2>
                        </div>
                        {server.members.length ? (
                            <div className="flex flex-wrap gap-3">
                                {server.members.map((member) => <div key={member.user.id} className="flex items-center gap-3 rounded-xl border border-gray-800 bg-gray-950/60 px-3 py-2"><EntityImage src={member.user.avatarUrl} name={member.user.displayName || member.user.username} shape="circle" size={34} /><div><p className="text-sm text-white">{member.user.displayName || member.user.username}</p><p className="text-xs text-gray-500">#{member.user.id} · {member.role}</p></div><button onClick={() => void removeMember(member)} className="ml-1 rounded-md px-2 py-1 text-xs text-red-300 hover:bg-red-500/10">Убрать</button></div>)}
                            </div>
                        ) : <p className="text-sm text-gray-500">Участники команды не назначены.</p>}
                        <div className="mt-5 grid gap-3 border-t border-gray-800 pt-4 md:grid-cols-[minmax(0,1fr)_auto]">
                            <div className="relative">
                                <label className="block text-xs text-gray-400" htmlFor="member-search">Найти пользователя в базе</label>
                                <input id="member-search" value={memberSearch} onChange={(event) => { setMemberSearch(event.target.value); setSelectedMember(null); setMemberResults([]); }} placeholder="Введите минимум 2 символа" className="mt-1 w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white" />
                                {selectedMember && <p className="mt-1 text-xs text-blue-300">Выбран: {selectedMember.displayName || selectedMember.username} (@{selectedMember.username}) · Роли аккаунта: {selectedMember.roles.join(', ') || 'не назначены'}</p>}
                                {memberResults.length > 0 && (
                                    <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-gray-700 bg-gray-900 p-1 shadow-xl">
                                        {memberResults.filter((user) => !server.members.some((member) => member.user.id === user.id)).map((user) => (
                                            <button key={user.id} type="button" onClick={() => { setSelectedMember(user); setMemberSearch(''); setMemberResults([]); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-gray-200 hover:bg-white/[0.05]">
                                                <EntityImage src={user.avatarUrl} name={user.displayName || user.username} shape="circle" size={30} />
                                                <span>{user.displayName || user.username}<span className="block text-xs text-gray-500">@{user.username} · #{user.id} · Роли аккаунта: {user.roles.join(', ') || 'не назначены'}</span></span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-end gap-2">
                                <label className="flex min-w-40 flex-col gap-1 text-xs text-gray-400">Роль в команде
                                    <AdminSelect compact value={memberRole} onChange={(event) => {
                                        const value = event.target.value;
                                        if (value === ServerOwnerRole.OWNER || value === ServerOwnerRole.ADMIN || value === ServerOwnerRole.MODERATOR || value === ServerOwnerRole.OPERATOR || value === ServerOwnerRole.SUPPORT) {
                                            setMemberRole(value);
                                        }
                                    }} className="mt-1">
                                        <option value={ServerOwnerRole.OWNER} disabled={hasOwner}>Владелец</option>
                                        <option value={ServerOwnerRole.ADMIN}>Администратор</option>
                                        <option value={ServerOwnerRole.MODERATOR}>Модератор</option>
                                        <option value={ServerOwnerRole.OPERATOR}>Оператор</option>
                                        <option value={ServerOwnerRole.SUPPORT}>Поддержка</option>
                                    </AdminSelect>
                                </label>
                                <button type="button" disabled={!selectedMember || savingMember} onClick={() => void addMember()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">{savingMember ? 'Добавление...' : 'Добавить'}</button>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold text-white">Магазин сервера</h2>
                                <p className="mt-1 text-sm text-gray-500">У сервера может быть не более одного магазина.</p>
                            </div>
                            {!shop && <button type="button" disabled={savingShop} onClick={() => void addShop()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50">{savingShop ? 'Добавление...' : 'Создать магазин'}</button>}
                        </div>
                        {shop ? (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-800 bg-gray-950/60 px-4 py-3">
                                <div>
                                    <p className="text-sm font-medium text-white">Магазин #{shop.id}</p>
                                    <p className="text-xs text-gray-500">Создан {new Date(shop.createdAt).toLocaleDateString('ru-RU')}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link href={`/servers/${id}/shop`} className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 transition-colors hover:bg-blue-500/20">Товары магазина</Link>
                                    <button type="button" onClick={() => void toggleShop(shop.isActive)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${shop.isActive ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20' : 'border-gray-700 bg-gray-800 text-gray-400 hover:text-white'}`}>
                                        {shop.isActive ? 'Активен · отключить' : 'Неактивен · включить'}
                                    </button>
                                </div>
                            </div>
                        ) : <p className="rounded-xl border border-dashed border-gray-800 p-6 text-center text-sm text-gray-500">У сервера пока нет магазина.</p>}
                    </section>
                </>
            ) : !error ? <p className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Сервер не найден</p> : null}
        </div>
    );
}
