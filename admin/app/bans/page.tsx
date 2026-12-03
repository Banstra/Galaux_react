'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AdminBanDto, PaginatedResponseDto } from '@galaux/core-types';
import { AdminTable } from '@/components/AdminTable';
import { adminApi } from '@/lib/admin-api';

interface BanForm {
    userId: string;
    serverId: string;
    cause: string;
    banTimeEnd: string;
}

const emptyForm: BanForm = { userId: '', serverId: '', cause: '', banTimeEnd: '' };

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

function fetchBans(page: number, limit: number) {
    return adminApi.get<PaginatedResponseDto<AdminBanDto>>(`/admin/bans?page=${page}&limit=${limit}`);
}

export default function BansPage() {
    const [bans, setBans] = useState<AdminBanDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<AdminBanDto | null>(null);
    const [form, setForm] = useState<BanForm>(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    const reloadBans = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await fetchBans(page, limit);
            setBans(result.data);
            setTotal(result.total);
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
                const result = await fetchBans(page, limit);
                if (current) {
                    setBans(result.data);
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

    const beginCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setShowForm(true);
    };

    const beginEdit = (ban: AdminBanDto) => {
        setEditing(ban);
        setForm({
            userId: String(ban.user.id),
            serverId: String(ban.serverId),
            cause: ban.cause ?? '',
            banTimeEnd: ban.banTimeEnd ? new Date(ban.banTimeEnd).toISOString().slice(0, 16) : '',
        });
        setShowForm(true);
    };

    const saveBan = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        const banTimeEnd = form.banTimeEnd ? new Date(form.banTimeEnd).toISOString() : null;
        try {
            if (editing) {
                await adminApi.patch(`/admin/bans/${editing.id}`, {
                    cause: form.cause || null,
                    banTimeEnd,
                });
            } else {
                await adminApi.post('/admin/bans', {
                    userId: Number(form.userId),
                    serverId: Number(form.serverId),
                    cause: form.cause || null,
                    banTimeEnd,
                });
            }
            await reloadBans();
            setShowForm(false);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSaving(false);
        }
    };

    const deleteBan = async (ban: AdminBanDto) => {
        if (!window.confirm(`Удалить бан пользователя ${ban.user.username}?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/admin/bans/${ban.id}`);
            setBans((current) => current.filter((entry) => entry.id !== ban.id));
            setTotal((current) => Math.max(0, current - 1));
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div><h2 className="text-3xl font-bold text-white">Баны</h2><p className="mt-2 text-gray-400">Управление блокировками игроков · {total}</p></div>
                <button onClick={beginCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500">Добавить бан</button>
            </header>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {showForm && (
                <form onSubmit={saveBan} className="grid gap-4 rounded-xl border border-gray-800 bg-gray-900 p-6 md:grid-cols-2">
                    <h3 className="text-lg font-semibold text-white md:col-span-2">{editing ? `Изменить бан #${editing.id}` : 'Новый бан'}</h3>
                    {!editing && <>
                        <label className="space-y-1 text-sm text-gray-400">ID пользователя<input required type="number" min={1} value={form.userId} onChange={(event) => setForm({ ...form, userId: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                        <label className="space-y-1 text-sm text-gray-400">ID сервера<input required type="number" min={1} value={form.serverId} onChange={(event) => setForm({ ...form, serverId: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    </>}
                    <label className="space-y-1 text-sm text-gray-400">Причина<input maxLength={255} value={form.cause} onChange={(event) => setForm({ ...form, cause: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <label className="space-y-1 text-sm text-gray-400">Дата окончания (пусто — бессрочно)<input type="datetime-local" value={form.banTimeEnd} onChange={(event) => setForm({ ...form, banTimeEnd: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <div className="flex gap-3 md:col-span-2">
                        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Сохранение...' : 'Сохранить'}</button>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-gray-800 px-4 py-2 text-white">Отмена</button>
                    </div>
                </form>
            )}
            <AdminTable>
                    <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        <tr className="border-b border-gray-800"><th className="px-6 py-4">ID</th><th className="px-6 py-4">Пользователь</th><th className="px-6 py-4">Сервер</th><th className="px-6 py-4">Причина</th><th className="px-6 py-4">Срок</th><th className="px-6 py-4">Кем выдан</th><th className="px-6 py-4 text-right">Действия</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {loading ? <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-400">Загрузка банов...</td></tr>
                            : bans.length === 0 ? <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-500">Баны не найдены</td></tr>
                                : bans.map((ban) => <tr key={ban.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                                    <td className="px-6 py-4 font-mono text-xs text-gray-500">#{ban.id}</td>
                                    <td className="px-6 py-4 text-white">{ban.user.displayName || ban.user.username}<div className="mt-1 text-xs text-gray-500">ID {ban.user.id}</div></td>
                                    <td className="px-6 py-4">{ban.server.name}<div className="mt-1 text-xs text-gray-500">ID {ban.server.id}</div></td>
                                    <td className="max-w-56 truncate px-6 py-4 text-gray-400">{ban.cause || '—'}</td>
                                    <td className="px-6 py-4">{ban.banTimeEnd ? new Date(ban.banTimeEnd).toLocaleString('ru-RU') : <span className="rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs text-red-200">Бессрочно</span>}</td>
                                    <td className="px-6 py-4">{ban.bannedBy.displayName || ban.bannedBy.username}</td>
                                    <td className="whitespace-nowrap px-6 py-4 text-right"><div className="inline-flex items-center gap-2"><button onClick={() => beginEdit(ban)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10">Изменить</button><button onClick={() => void deleteBan(ban)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10">Удалить</button></div></td>
                                </tr>)}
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
