'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { McVersionDto, PaginatedResponseDto } from '@galaux/core-types';
import { AdminTable } from '@/components/AdminTable';
import { adminApi } from '@/lib/admin-api';

interface VersionForm {
    name: string;
    releaseVersion: string;
    downloadLink: string;
}

const emptyForm: VersionForm = {
    name: '',
    releaseVersion: '',
    downloadLink: '',
};

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

export default function MinecraftVersionsPage() {
    const [versions, setVersions] = useState<McVersionDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<McVersionDto | null>(null);
    const [form, setForm] = useState<VersionForm>(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    const reloadVersions = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await adminApi.get<PaginatedResponseDto<McVersionDto>>(
                `/mc-version?page=${page}&limit=${limit}`,
            );
            setVersions(result.data);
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
                const result = await adminApi.get<PaginatedResponseDto<McVersionDto>>(
                    `/mc-version?page=${page}&limit=${limit}`,
                );
                if (current) {
                    setVersions(result.data);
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

    const beginEdit = (version: McVersionDto) => {
        setEditing(version);
        setForm({
            name: version.name,
            releaseVersion: version.releaseVersion ?? '',
            downloadLink: version.downloadLink ?? '',
        });
        setShowForm(true);
    };

    const saveVersion = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        const payload = {
            name: form.name,
            releaseVersion: form.releaseVersion || null,
            downloadLink: form.downloadLink || null,
        };

        try {
            if (editing) {
                const updated = await adminApi.patch<McVersionDto>(
                    `/mc-version/${editing.id}`,
                    payload,
                );
                setVersions((current) =>
                    current.map((version) => version.id === updated.id ? updated : version),
                );
            } else {
                await adminApi.post<McVersionDto>('/mc-version', payload);
                if (page === 1) await reloadVersions();
                else setPage(1);
            }
            setShowForm(false);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSaving(false);
        }
    };

    const deleteVersion = async (version: McVersionDto) => {
        if (!window.confirm(`Удалить версию «${version.name}»?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/mc-version/${version.id}`);
            setVersions((current) => current.filter((entry) => entry.id !== version.id));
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
                    <h2 className="text-3xl font-bold text-white">Версии Minecraft</h2>
                    <p className="mt-2 text-gray-400">Каталог версий для серверов и модов · {total}</p>
                </div>
                <button onClick={beginCreate} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500">
                    Добавить версию
                </button>
            </header>

            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}

            {showForm && (
                <form onSubmit={saveVersion} className="grid gap-4 rounded-xl border border-gray-800 bg-gray-900 p-6 md:grid-cols-2">
                    <h3 className="text-lg font-semibold text-white md:col-span-2">
                        {editing ? `Изменить версию: ${editing.name}` : 'Новая версия Minecraft'}
                    </h3>
                    <label className="space-y-1 text-sm text-gray-400">
                        Название версии
                        <input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <label className="space-y-1 text-sm text-gray-400">
                        Номер релиза
                        <input maxLength={50} value={form.releaseVersion} onChange={(event) => setForm({ ...form, releaseVersion: event.target.value })} placeholder="1.21.4" className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <label className="space-y-1 text-sm text-gray-400 md:col-span-2">
                        Ссылка для загрузки
                        <input type="url" maxLength={255} value={form.downloadLink} onChange={(event) => setForm({ ...form, downloadLink: event.target.value })} placeholder="https://" className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" />
                    </label>
                    <div className="flex gap-3 md:col-span-2">
                        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
                            {saving ? 'Сохранение...' : 'Сохранить'}
                        </button>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-gray-800 px-4 py-2 text-white">
                            Отмена
                        </button>
                    </div>
                </form>
            )}

            <AdminTable>
                <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    <tr className="border-b border-gray-800">
                        <th className="px-6 py-4">ID</th>
                        <th className="px-6 py-4">Версия</th>
                        <th className="px-6 py-4">Релиз</th>
                        <th className="px-6 py-4">Загрузка</th>
                        <th className="px-6 py-4 text-right">Действия</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                    {loading ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400">Загрузка версий...</td></tr>
                    ) : versions.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">Версии не найдены</td></tr>
                    ) : versions.map((version) => (
                        <tr key={version.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                            <td className="px-6 py-4 font-mono text-xs text-gray-500">#{version.id}</td>
                            <td className="px-6 py-4 font-medium text-white">{version.name}</td>
                            <td className="px-6 py-4 text-gray-300">{version.releaseVersion || '—'}</td>
                            <td className="max-w-xs truncate px-6 py-4 text-sm">
                                {version.downloadLink ? <a href={version.downloadLink} target="_blank" rel="noreferrer" className="text-blue-300 hover:text-blue-200">Открыть ссылку</a> : <span className="text-gray-500">—</span>}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                    <button onClick={() => beginEdit(version)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-blue-300 hover:border-blue-500/40 hover:bg-blue-500/10">Изменить</button>
                                    <button onClick={() => void deleteVersion(version)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-red-300 hover:border-red-500/40 hover:bg-red-500/10">Удалить</button>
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

            <p className="text-sm text-gray-500">
                Удалить версию можно только если она не назначена серверам или модам. <Link href="/servers" className="text-blue-300 hover:text-blue-200">К серверам</Link>
            </p>
        </div>
    );
}
