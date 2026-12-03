'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { McVersionDto, ModpackSummaryDto, PaginatedResponseDto, ServerDto } from '@galaux/core-types';
import { AdminSelect } from '@/components/AdminSelect';
import { AdminTable } from '@/components/AdminTable';
import { adminApi } from '@/lib/admin-api';

interface ServerForm {
    name: string;
    ip: string;
    status: string;
    description: string;
    isWhitelist: boolean;
    mcVersionId: string;
}

const emptyForm: ServerForm = {
    name: '',
    ip: '',
    status: 'offline',
    description: '',
    isWhitelist: false,
    mcVersionId: '',
};

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

function fetchServerData(page: number, limit: number) {
    return Promise.all([
        adminApi.get<PaginatedResponseDto<ServerDto>>(`/server?page=${page}&limit=${limit}`),
        adminApi.get<PaginatedResponseDto<ModpackSummaryDto>>('/modpack?page=1&limit=100'),
        adminApi.get<PaginatedResponseDto<McVersionDto>>('/mc-version?page=1&limit=100'),
    ]);
}

export default function ServersPage() {
    const [servers, setServers] = useState<ServerDto[]>([]);
    const [modpacks, setModpacks] = useState<ModpackSummaryDto[]>([]);
    const [minecraftVersions, setMinecraftVersions] = useState<McVersionDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<ServerDto | null>(null);
    const [form, setForm] = useState<ServerForm>(emptyForm);
    const [modpackIds, setModpackIds] = useState<Record<number, string>>({});
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    const reloadData = async () => {
        setLoading(true);
        setError(null);
        try {
            const [serverResult, modpackResult, versionResult] = await fetchServerData(page, limit);
            setServers(serverResult.data);
            setTotal(serverResult.total);
            setModpacks(modpackResult.data);
            setMinecraftVersions(versionResult.data);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let current = true;
        const load = async () => {
            try {
                const [serverResult, modpackResult, versionResult] = await fetchServerData(page, limit);
                if (current) {
                    setServers(serverResult.data);
                    setTotal(serverResult.total);
                    setModpacks(modpackResult.data);
                    setMinecraftVersions(versionResult.data);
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

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setShowForm(true);
    };

    const openEdit = (server: ServerDto) => {
        setEditing(server);
        setForm({
            name: server.name,
            ip: server.ip,
            status: server.status,
            description: server.description ?? '',
            isWhitelist: server.isWhitelist,
            mcVersionId: String(server.mcVersion?.id ?? ''),
        });
        setShowForm(true);
    };

    const saveServer = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        try {
            if (editing) {
                const updated = await adminApi.patch<ServerDto>(`/server/${editing.id}`, {
                    name: form.name,
                    ip: form.ip,
                    status: form.status,
                    description: form.description || null,
                    isWhitelist: form.isWhitelist,
                    mcVersionId: Number(form.mcVersionId),
                });
                setServers((current) => current.map((server) => server.id === updated.id ? updated : server));
            } else {
                await adminApi.post<ServerDto>('/server', {
                    name: form.name,
                    ip: form.ip,
                    status: form.status,
                    description: form.description || null,
                    isWhitelist: form.isWhitelist,
                    mcVersionId: Number(form.mcVersionId),
                });
                await reloadData();
            }
            setShowForm(false);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSaving(false);
        }
    };

    const assignModpack = async (server: ServerDto) => {
        const modpackId = Number(modpackIds[server.id]);
        if (!modpackId) return;
        setError(null);
        try {
            const updated = await adminApi.patch<ServerDto>(`/server/${server.id}/modpack`, { modpackId });
            setServers((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const deleteServer = async (server: ServerDto) => {
        if (!window.confirm(`Удалить сервер «${server.name}»?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/server/${server.id}`);
            setServers((current) => current.filter((entry) => entry.id !== server.id));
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
                    <h2 className="text-3xl font-bold text-white">Серверы</h2>
                    <p className="mt-2 text-gray-400">Управление серверами и назначенными модпаками · {total}</p>
                </div>
                <button onClick={openCreate} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500">Добавить сервер</button>
            </header>

            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}

            {showForm && (
                <form onSubmit={saveServer} className="grid gap-4 rounded-xl border border-gray-800 bg-gray-900 p-6 md:grid-cols-2">
                    <h3 className="text-lg font-semibold text-white md:col-span-2">{editing ? `Сервер: ${editing.name}` : 'Новый сервер'}</h3>
                    <label className="space-y-1 text-sm text-gray-400">Название
                        <input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <label className="space-y-1 text-sm text-gray-400">IP-адрес
                        <input required maxLength={255} value={form.ip} onChange={(event) => setForm({ ...form, ip: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <label className="space-y-1 text-sm text-gray-400">Статус
                        <input maxLength={20} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <label className="space-y-1 text-sm text-gray-400">Описание
                        <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <label className="flex flex-col gap-1 text-sm text-gray-400">
                        Версия Minecraft
                        <AdminSelect required value={form.mcVersionId} onChange={(event) => setForm({ ...form, mcVersionId: event.target.value })}>
                            <option value="">Выберите версию</option>
                            {minecraftVersions.map((version) => (
                                <option key={version.id} value={version.id}>
                                    {version.releaseVersion && version.name !== version.releaseVersion
                                        ? `${version.releaseVersion} — ${version.name}`
                                        : version.releaseVersion || version.name}
                                </option>
                            ))}
                        </AdminSelect>
                        {minecraftVersions.length === 0 && <Link href="/minecraft-versions" className="block text-xs text-blue-300 hover:text-blue-200">Сначала добавьте версию Minecraft</Link>}
                        </label>
                    <label className="flex items-center gap-2 self-end pb-2 text-sm text-gray-300">
                        <input type="checkbox" checked={form.isWhitelist} onChange={(event) => setForm({ ...form, isWhitelist: event.target.checked })} />
                        Включить whitelist
                    </label>
                    <div className="flex gap-3 md:col-span-2">
                        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Сохранение...' : 'Сохранить'}</button>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-gray-800 px-4 py-2 text-white">Отмена</button>
                    </div>
                </form>
            )}

            <AdminTable>
                    <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        <tr className="border-b border-gray-800"><th className="px-6 py-4">ID</th><th className="px-6 py-4">Сервер</th><th className="px-6 py-4">Статус</th><th className="px-6 py-4">Онлайн</th><th className="px-6 py-4">Модпак</th><th className="px-6 py-4 text-right">Действия</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {loading ? (
                            <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-400">Загрузка серверов...</td></tr>
                        ) : servers.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">Серверы не найдены</td></tr>
                        ) : servers.map((server) => (
                            <tr key={server.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                                <td className="px-6 py-4 font-mono text-xs text-gray-500">#{server.id}</td>
                                <td className="px-6 py-4">
                                    <Link href={`/servers/${server.id}`} className="font-medium text-white transition-colors hover:text-blue-300">{server.name}</Link>
                                    <div className="mt-1 text-xs text-gray-500">{server.ip}</div>
                                    <div className="mt-1 text-xs text-gray-500">Minecraft {server.mcVersion?.releaseVersion || server.mcVersion?.name || '—'}</div>
                                </td>
                                <td className="px-6 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs ${server.status.toLowerCase() === 'online' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-gray-700 bg-gray-800/70 text-gray-400'}`}>{server.status}</span></td>
                                <td className="px-6 py-4 tabular-nums text-gray-200">{server.onlinePlayers}{server.maxPlayers !== null ? <span className="text-gray-500"> / {server.maxPlayers}</span> : ''}</td>
                                <td className="px-6 py-4">
                                    <div>{server.modpack?.name ?? 'Не назначен'}</div>
                                    <div className="mt-2 flex gap-2">
                                        <AdminSelect compact className="max-w-48" aria-label={`Модпак сервера ${server.name}`} value={modpackIds[server.id] ?? ''} onChange={(event) => setModpackIds({ ...modpackIds, [server.id]: event.target.value })}>
                                            <option value="">Выбрать...</option>
                                            {modpacks.map((modpack) => <option key={modpack.id} value={modpack.id}>{modpack.name}</option>)}
                                        </AdminSelect>
                                        <button onClick={() => void assignModpack(server)} disabled={!modpackIds[server.id]} className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-xs font-medium text-purple-200 transition-colors hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40">Назначить</button>
                                    </div>
                                </td>
                                <td className="whitespace-nowrap px-6 py-4 text-right">
                                    <div className="inline-flex items-center gap-2">
                                        <Link href={`/servers/${server.id}`} className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 transition-colors hover:bg-blue-500/20">Подробнее</Link>
                                        <button onClick={() => openEdit(server)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10">Изменить</button>
                                        <button onClick={() => void deleteServer(server)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10">Удалить</button>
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
