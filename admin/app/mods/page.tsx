'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { McVersionDto, ModCatalogDto, PaginatedResponseDto } from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { AdminTable } from '@/components/AdminTable';
import { adminApi } from '@/lib/admin-api';

interface ModForm {
    name: string;
    slug: string;
    description: string;
    iconUrl: string;
    modrinthId: string;
    curseforgeId: string;
    mcVersionIds: number[];
}
const emptyForm: ModForm = {
    name: '',
    slug: '',
    description: '',
    iconUrl: '',
    modrinthId: '',
    curseforgeId: '',
    mcVersionIds: [],
};

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

function fetchMods(page: number, limit: number) {
    return adminApi.get<PaginatedResponseDto<ModCatalogDto>>(`/mod?page=${page}&limit=${limit}`);
}

export default function ModsPage() {
    const [mods, setMods] = useState<ModCatalogDto[]>([]);
    const [minecraftVersions, setMinecraftVersions] = useState<McVersionDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<ModCatalogDto | null>(null);
    const [form, setForm] = useState<ModForm>(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    const reloadMods = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await fetchMods(page, limit);
            setMods(result.data);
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
                const result = await fetchMods(page, limit);
                if (current) {
                    setMods(result.data);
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

    useEffect(() => {
        let current = true;
        const loadVersions = async () => {
            try {
                const result = await adminApi.get<PaginatedResponseDto<McVersionDto>>(
                    '/mc-version?page=1&limit=100',
                );
                if (current) setMinecraftVersions(result.data);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            }
        };
        void loadVersions();
        return () => { current = false; };
    }, []);

    const beginCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setShowForm(true);
    };

    const beginEdit = (mod: ModCatalogDto) => {
        setEditing(mod);
        setForm({
            name: mod.name,
            slug: mod.slug ?? '',
            description: mod.description ?? '',
            iconUrl: mod.iconUrl ?? '',
            modrinthId: mod.modrinthId ?? '',
            curseforgeId: mod.curseforgeId ?? '',
            mcVersionIds: mod.mcVersionIds,
        });
        setShowForm(true);
    };

    const saveMod = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        const payload = {
            name: form.name,
            slug: form.slug || null,
            description: form.description || null,
            iconUrl: form.iconUrl || null,
            modrinthId: form.modrinthId || null,
            curseforgeId: form.curseforgeId || null,
            mcVersionIds: form.mcVersionIds,
        };
        try {
            if (editing) {
                const updated = await adminApi.patch<ModCatalogDto>(`/mod/${editing.id}`, payload);
                setMods((current) => current.map((mod) => mod.id === updated.id ? updated : mod));
            } else {
                await adminApi.post<ModCatalogDto>('/mod', payload);
                await reloadMods();
            }
            setShowForm(false);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSaving(false);
        }
    };

    const deleteMod = async (mod: ModCatalogDto) => {
        if (!window.confirm(`Удалить мод «${mod.name}»?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/mod/${mod.id}`);
            setMods((current) => current.filter((entry) => entry.id !== mod.id));
            setTotal((current) => Math.max(0, current - 1));
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div><h2 className="text-3xl font-bold text-white">Моды</h2><p className="mt-2 text-gray-400">Каталог модов · {total}</p></div>
                <button onClick={beginCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500">Добавить мод</button>
            </header>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {showForm && (
                <form onSubmit={saveMod} className="grid gap-4 rounded-xl border border-gray-800 bg-gray-900 p-6 md:grid-cols-2">
                    <h3 className="text-lg font-semibold text-white md:col-span-2">{editing ? `Изменить мод: ${editing.name}` : 'Новый мод'}</h3>
                    <label className="space-y-1 text-sm text-gray-400">Название<input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <label className="space-y-1 text-sm text-gray-400">Slug<input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <label className="space-y-1 text-sm text-gray-400">Описание<input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <label className="space-y-1 text-sm text-gray-400">URL иконки<input type="url" value={form.iconUrl} onChange={(event) => setForm({ ...form, iconUrl: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <label className="space-y-1 text-sm text-gray-400">Modrinth ID<input value={form.modrinthId} onChange={(event) => setForm({ ...form, modrinthId: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <label className="space-y-1 text-sm text-gray-400">CurseForge ID<input value={form.curseforgeId} onChange={(event) => setForm({ ...form, curseforgeId: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    <fieldset className="space-y-2 md:col-span-2">
                        <legend className="text-sm text-gray-400">Совместимые версии Minecraft</legend>
                        {minecraftVersions.length ? (
                            <div className="grid max-h-48 gap-2 overflow-y-auto rounded-xl border border-gray-800 bg-gray-950/60 p-3 sm:grid-cols-2">
                                {minecraftVersions.map((version) => (
                                    <label key={version.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-white/[0.04]">
                                        <input
                                            type="checkbox"
                                            checked={form.mcVersionIds.includes(version.id)}
                                            onChange={(event) => setForm({
                                                ...form,
                                                mcVersionIds: event.target.checked
                                                    ? [...form.mcVersionIds, version.id]
                                                    : form.mcVersionIds.filter((id) => id !== version.id),
                                            })}
                                            className="accent-blue-500"
                                        />
                                        <span>{version.releaseVersion || version.name}</span>
                                        {version.releaseVersion && version.name !== version.releaseVersion && <span className="truncate text-xs text-gray-500">{version.name}</span>}
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-xl border border-gray-800 bg-gray-950/60 p-3 text-sm text-gray-500">
                                Версии Minecraft не добавлены. <Link href="/minecraft-versions" className="text-blue-300 hover:text-blue-200">Перейти к управлению версиями</Link>
                            </div>
                        )}
                    </fieldset>
                    <div className="flex gap-3 md:col-span-2">
                        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Сохранение...' : 'Сохранить'}</button>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-gray-800 px-4 py-2 text-white">Отмена</button>
                    </div>
                </form>
            )}
            <AdminTable>
                    <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        <tr className="border-b border-gray-800"><th className="px-6 py-4">ID</th><th className="px-6 py-4">Мод</th><th className="px-6 py-4">Идентификаторы</th><th className="px-6 py-4">Версии MC</th><th className="px-6 py-4 text-right">Действия</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {loading ? <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400">Загрузка модов...</td></tr>
                            : mods.length === 0 ? <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">Моды не найдены</td></tr>
                                : mods.map((mod) => <tr key={mod.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                                    <td className="px-6 py-4 font-mono text-xs text-gray-500">#{mod.id}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <EntityImage src={mod.iconUrl} name={mod.name} size={40} />
                                            <div>
                                                <Link href={`/mods/${mod.id}`} className="font-medium text-white transition-colors hover:text-blue-300">{mod.name}</Link>
                                                <div className="mt-1 text-xs text-gray-500">{mod.slug ?? 'без slug'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-xs leading-5 text-gray-400">Modrinth: <span className="text-gray-200">{mod.modrinthId ?? '—'}</span><br />CurseForge: <span className="text-gray-200">{mod.curseforgeId ?? '—'}</span></td>
                                    <td className="px-6 py-4">{mod.mcVersionIds.length ? <div className="flex flex-wrap gap-1">{mod.mcVersionIds.map((id) => {
                                        const version = minecraftVersions.find((entry) => entry.id === id);
                                        return <span key={id} className="rounded-md border border-gray-700 bg-gray-800/70 px-2 py-1 text-xs text-gray-300">{version?.releaseVersion || version?.name || `Неизвестная версия (#${id})`}</span>;
                                    })}</div> : <span className="text-gray-500">—</span>}</td>
                                    <td className="whitespace-nowrap px-6 py-4 text-right"><div className="inline-flex items-center gap-2"><Link href={`/mods/${mod.id}`} className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 transition-colors hover:bg-blue-500/20">Подробнее</Link><button onClick={() => beginEdit(mod)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10">Изменить</button><button onClick={() => void deleteMod(mod)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10">Удалить</button></div></td>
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
