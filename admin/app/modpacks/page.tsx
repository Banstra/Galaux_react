'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { McVersionDto, ModCatalogDto, ModpackDto, ModpackSummaryDto, PaginatedResponseDto } from '@galaux/core-types';
import { AdminSelect } from '@/components/AdminSelect';
import { EntityImage } from '@/components/EntityImage';
import { AdminTable } from '@/components/AdminTable';
import { adminApi } from '@/lib/admin-api';

interface ModpackForm {
    name: string;
    description: string;
    iconUrl: string;
    mcVersion: string;
    version: string;
}

const emptyForm: ModpackForm = {
    name: '',
    description: '',
    iconUrl: '',
    mcVersion: '',
    version: '',
};

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

function fetchModpackData(page: number, limit: number) {
    return adminApi.get<PaginatedResponseDto<ModpackSummaryDto>>(`/modpack?page=${page}&limit=${limit}`);
}

function mcVersionValue(version: McVersionDto): string {
    return version.releaseVersion || version.name;
}

export default function ModpacksPage() {
    const [modpacks, setModpacks] = useState<ModpackSummaryDto[]>([]);
    const [mods, setMods] = useState<ModCatalogDto[]>([]);
    const [minecraftVersions, setMinecraftVersions] = useState<McVersionDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [editing, setEditing] = useState<ModpackDto | null>(null);
    const [loadingEditId, setLoadingEditId] = useState<number | null>(null);
    const [form, setForm] = useState<ModpackForm>(emptyForm);
    const [selectedMods, setSelectedMods] = useState<number[]>([]);
    const [selectedModInfo, setSelectedModInfo] = useState<Record<number, { name: string; iconUrl: string | null }>>({});
    const [modSearch, setModSearch] = useState('');
    const [modPage, setModPage] = useState(1);
    const [modsTotal, setModsTotal] = useState(0);
    const [loadingMods, setLoadingMods] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    const reloadData = async () => {
        setLoading(true);
        setError(null);
        try {
            const modpackResult = await fetchModpackData(page, limit);
            setModpacks(modpackResult.data);
            setTotal(modpackResult.total);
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
                const modpackResult = await fetchModpackData(page, limit);
                if (current) {
                    setModpacks(modpackResult.data);
                    setTotal(modpackResult.total);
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

    useEffect(() => {
        if (!showForm) return;
        let current = true;
        const timer = window.setTimeout(async () => {
            setLoadingMods(true);
            const query = new URLSearchParams({ page: String(modPage), limit: '50' });
            if (modSearch.trim()) query.set('search', modSearch.trim());
            try {
                const result = await adminApi.get<PaginatedResponseDto<ModCatalogDto>>(`/mod?${query}`);
                if (current) {
                    setMods((existing) => modPage === 1 ? result.data : [...existing, ...result.data]);
                    setModsTotal(result.total);
                }
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoadingMods(false);
            }
        }, 250);
        return () => {
            current = false;
            window.clearTimeout(timer);
        };
    }, [modPage, modSearch, showForm]);

    const beginCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setSelectedMods([]);
        setSelectedModInfo({});
        setMods([]);
        setModSearch('');
        setModPage(1);
        setShowForm(true);
    };

    const beginEdit = async (summary: ModpackSummaryDto) => {
        setLoadingEditId(summary.id);
        setError(null);
        try {
            const modpack = await adminApi.get<ModpackDto>(`/modpack/${summary.id}`);
            setEditing(modpack);
            setForm({
                name: modpack.name,
                description: modpack.description ?? '',
                iconUrl: modpack.iconUrl ?? '',
                mcVersion: modpack.mcVersion,
                version: modpack.version,
            });
            setSelectedMods(modpack.mods.map((mod) => mod.id));
            setSelectedModInfo(Object.fromEntries(
                modpack.mods.map((mod) => [mod.id, { name: mod.name, iconUrl: mod.iconUrl }]),
            ));
            setMods([]);
            setModSearch('');
            setModPage(1);
            setShowForm(true);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setLoadingEditId(null);
        }
    };

    const toggleMod = (mod: ModCatalogDto) => {
        if (selectedMods.includes(mod.id)) {
            setSelectedMods((current) => current.filter((id) => id !== mod.id));
            setSelectedModInfo((current) => {
                const next = { ...current };
                delete next[mod.id];
                return next;
            });
            return;
        }

        setSelectedMods((current) => [...current, mod.id]);
        setSelectedModInfo((current) => ({
            ...current,
            [mod.id]: { name: mod.name, iconUrl: mod.iconUrl },
        }));
    };

    const removeSelectedMod = (id: number) => {
        setSelectedMods((current) => current.filter((item) => item !== id));
        setSelectedModInfo((current) => {
            const next = { ...current };
            delete next[id];
            return next;
        });
    };

    const saveModpack = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        const payload = {
            name: form.name,
            description: form.description || null,
            iconUrl: form.iconUrl || null,
            mcVersion: form.mcVersion,
            version: form.version,
            mods: selectedMods,
        };
        try {
            if (editing) {
                const updated = await adminApi.patch<ModpackDto>(`/modpack/${editing.id}`, payload);
                setModpacks((current) => current.map((entry) => entry.id === updated.id ? {
                    id: updated.id,
                    name: updated.name,
                    description: updated.description,
                    iconUrl: updated.iconUrl,
                    mcVersion: updated.mcVersion,
                    version: updated.version,
                    modsCount: updated.mods.length,
                } : entry));
            } else {
                await adminApi.post<ModpackDto>('/modpack', payload);
                await reloadData();
            }
            setShowForm(false);
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSaving(false);
        }
    };

    const deleteModpack = async (modpack: ModpackSummaryDto) => {
        if (!window.confirm(`Удалить модпак «${modpack.name}»?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/modpack/${modpack.id}`);
            setModpacks((current) => current.filter((entry) => entry.id !== modpack.id));
            setTotal((current) => Math.max(0, current - 1));
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div><h2 className="text-3xl font-bold text-white">Модпаки</h2><p className="mt-2 text-gray-400">Сборки и состав модов · {total}</p></div>
                <button onClick={beginCreate} className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500">Добавить модпак</button>
            </header>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {showForm && (
                <form onSubmit={saveModpack} className="space-y-5 rounded-xl border border-gray-800 bg-gray-900 p-6">
                    <h3 className="text-lg font-semibold text-white">{editing ? `Изменить модпак: ${editing.name}` : 'Новый модпак'}</h3>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="space-y-1 text-sm text-gray-400">Название<input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                        <label className="flex flex-col gap-1 text-sm text-gray-400">Версия Minecraft
                            <AdminSelect required value={form.mcVersion} onChange={(event) => setForm({ ...form, mcVersion: event.target.value })}>
                                <option value="">Выберите версию</option>
                                {form.mcVersion && !minecraftVersions.some((version) => mcVersionValue(version) === form.mcVersion) && <option value={form.mcVersion}>Существующая версия: {form.mcVersion}</option>}
                                {minecraftVersions.map((version) => <option key={version.id} value={mcVersionValue(version)}>{version.releaseVersion && version.name !== version.releaseVersion ? `${version.releaseVersion} — ${version.name}` : version.releaseVersion || version.name}</option>)}
                            </AdminSelect>
                            {minecraftVersions.length === 0 && <Link href="/minecraft-versions" className="block text-xs text-blue-300 hover:text-blue-200">Сначала добавьте версию Minecraft</Link>}
                        </label>
                        <label className="space-y-1 text-sm text-gray-400">Версия модпака<input required value={form.version} onChange={(event) => setForm({ ...form, version: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                        <label className="space-y-1 text-sm text-gray-400">URL иконки<input type="url" value={form.iconUrl} onChange={(event) => setForm({ ...form, iconUrl: event.target.value })} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                        <label className="space-y-1 text-sm text-gray-400 md:col-span-2">Описание<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={2} className="w-full rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-white" /></label>
                    </div>
                    <fieldset>
                        <legend className="mb-2 text-sm text-gray-400">Моды в сборке · выбрано {selectedMods.length}</legend>
                        {selectedMods.length > 0 && (
                            <div className="mb-3 flex flex-wrap gap-2">
                                {selectedMods.map((id) => {
                                    const mod = selectedModInfo[id];
                                    return (
                                        <span key={id} className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 py-1 pl-1 pr-2 text-xs text-blue-100">
                                            <EntityImage src={mod?.iconUrl} name={mod?.name ?? `Мод ${id}`} size={22} />
                                            <span className="max-w-40 truncate">{mod?.name ?? `Мод #${id}`}</span>
                                            <button type="button" aria-label={`Убрать мод ${mod?.name ?? id}`} onClick={() => removeSelectedMod(id)} className="ml-1 text-blue-200/70 hover:text-white">×</button>
                                        </span>
                                    );
                                })}
                            </div>
                        )}
                        <div className="overflow-hidden rounded-xl border border-gray-800 bg-gray-950/60">
                            <input
                                type="search"
                                value={modSearch}
                                onChange={(event) => { setMods([]); setModPage(1); setModSearch(event.target.value); }}
                                placeholder="Найти мод по названию или slug..."
                                aria-label="Поиск модов"
                                className="w-full border-b border-gray-800 bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-blue-500"
                            />
                            <div role="listbox" aria-label="Каталог модов" className="max-h-56 overflow-y-auto p-2">
                                {mods.map((mod) => {
                                    const selected = selectedMods.includes(mod.id);
                                    return (
                                        <button
                                            key={mod.id}
                                            type="button"
                                            role="option"
                                            aria-selected={selected}
                                            onClick={() => toggleMod(mod)}
                                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${selected ? 'bg-blue-500/10 text-white' : 'text-gray-300 hover:bg-gray-800/70'}`}
                                        >
                                            <EntityImage src={mod.iconUrl} name={mod.name} size={34} />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm">{mod.name}</span>
                                                <span className="block truncate text-xs text-gray-500">{mod.slug || `ID ${mod.id}`}</span>
                                            </span>
                                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs ${selected ? 'border-blue-400 bg-blue-500 text-white' : 'border-gray-600 text-transparent'}`}>✓</span>
                                        </button>
                                    );
                                })}
                                {loadingMods && <p className="px-3 py-4 text-center text-sm text-gray-500">Поиск модов...</p>}
                                {!loadingMods && mods.length === 0 && <p className="px-3 py-4 text-center text-sm text-gray-500">{modSearch.trim() ? 'Ничего не найдено' : 'Каталог модов пуст'}</p>}
                            </div>
                            {mods.length < modsTotal && (
                                <div className="border-t border-gray-800 p-2 text-center">
                                    <button type="button" disabled={loadingMods} onClick={() => setModPage((current) => current + 1)} className="rounded-lg px-3 py-2 text-xs font-medium text-blue-300 transition-colors hover:bg-blue-500/10 disabled:opacity-50">
                                        Показать ещё · найдено {modsTotal}
                                    </button>
                                </div>
                            )}
                        </div>
                    </fieldset>
                    <div className="flex gap-3">
                        <button disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Сохранение...' : 'Сохранить'}</button>
                        <button type="button" onClick={() => setShowForm(false)} className="rounded-lg bg-gray-800 px-4 py-2 text-white">Отмена</button>
                    </div>
                </form>
            )}
            <div className="space-y-3 lg:hidden">
                {loading ? (
                    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-400">Загрузка модпаков...</div>
                ) : modpacks.length === 0 ? (
                    <div className="rounded-2xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-500">Модпаки не найдены</div>
                ) : modpacks.map((modpack) => (
                    <article key={modpack.id} className="rounded-2xl border border-gray-800 bg-gray-900/80 p-4 shadow-lg shadow-black/10">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <EntityImage src={modpack.iconUrl} name={modpack.name} size={44} />
                                <div className="min-w-0">
                                    <h3 className="truncate font-semibold text-white"><Link href={`/modpacks/${modpack.id}`} className="transition-colors hover:text-blue-300">{modpack.name}</Link></h3>
                                    <p className="mt-1 text-xs text-gray-500">ID #{modpack.id} · Версия {modpack.version}</p>
                                </div>
                            </div>
                            <span className="shrink-0 rounded-md border border-gray-700 bg-gray-800/70 px-2 py-1 font-mono text-xs text-gray-200">{modpack.mcVersion}</span>
                        </div>
                        <p className="mt-4 text-sm text-gray-400">Модов в сборке: <span className="font-medium text-gray-200">{modpack.modsCount}</span></p>
                        <div className="mt-4 flex gap-2 border-t border-gray-800 pt-3">
                            <Link href={`/modpacks/${modpack.id}`} className="flex-1 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-center text-xs font-medium text-blue-200 transition-colors hover:bg-blue-500/20">Подробнее</Link>
                            <button disabled={loadingEditId === modpack.id} onClick={() => void beginEdit(modpack)} className="flex-1 rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-2 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10 disabled:opacity-50">{loadingEditId === modpack.id ? 'Загрузка...' : 'Изменить'}</button>
                            <button onClick={() => void deleteModpack(modpack)} className="flex-1 rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10">Удалить</button>
                        </div>
                    </article>
                ))}
            </div>
            <div className="hidden lg:block">
            <AdminTable>
                    <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        <tr className="border-b border-gray-800">
                            <th className="px-6 py-4">ID</th><th className="px-6 py-4">Модпак</th><th className="px-6 py-4">Minecraft</th><th className="px-6 py-4">Модов</th><th className="px-6 py-4 text-right">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {loading ? <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400">Загрузка модпаков...</td></tr>
                            : modpacks.length === 0 ? <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">Модпаки не найдены</td></tr>
                                : modpacks.map((modpack) => <tr key={modpack.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                                    <td className="px-6 py-4 font-mono text-xs text-gray-500">#{modpack.id}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <EntityImage src={modpack.iconUrl} name={modpack.name} size={42} />
                                            <div>
                                                <Link href={`/modpacks/${modpack.id}`} className="font-medium text-white transition-colors hover:text-blue-300">{modpack.name}</Link>
                                                <div className="mt-1 text-xs text-gray-500">Версия {modpack.version}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4"><span className="rounded-md border border-gray-700 bg-gray-800/70 px-2.5 py-1 font-mono text-xs text-gray-200">{modpack.mcVersion}</span></td>
                                    <td className="px-6 py-4 tabular-nums text-gray-300">{modpack.modsCount}</td>
                                    <td className="whitespace-nowrap px-6 py-4 text-right">
                                        <div className="inline-flex items-center gap-2">
                                            <Link href={`/modpacks/${modpack.id}`} className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-200 transition-colors hover:bg-blue-500/20">Подробнее</Link>
                                            <button disabled={loadingEditId === modpack.id} onClick={() => void beginEdit(modpack)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-500/40 hover:bg-blue-500/10 disabled:opacity-50">{loadingEditId === modpack.id ? 'Загрузка...' : 'Изменить'}</button>
                                            <button onClick={() => void deleteModpack(modpack)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10">Удалить</button>
                                        </div>
                                    </td>
                                </tr>)}
                    </tbody>
            </AdminTable>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900 p-4">
                <button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current - 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Назад</button>
                <span className="text-sm text-gray-400">Страница {page} из {pageCount}</span>
                <button disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current + 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Вперёд</button>
            </div>
        </div>
    );
}
