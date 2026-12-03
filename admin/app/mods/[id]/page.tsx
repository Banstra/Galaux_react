'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { McVersionDto, ModCatalogDto, PaginatedResponseDto } from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { adminApi } from '@/lib/admin-api';

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить мод';
}

export default function ModDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const [mod, setMod] = useState<ModCatalogDto | null>(null);
    const [minecraftVersions, setMinecraftVersions] = useState<McVersionDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        const loadMod = async () => {
            try {
                const [result, versionResult] = await Promise.all([
                    adminApi.get<ModCatalogDto>(`/mod/${id}`),
                    adminApi.get<PaginatedResponseDto<McVersionDto>>('/mc-version?page=1&limit=100'),
                ]);
                if (current) {
                    setMod(result);
                    setMinecraftVersions(versionResult.data);
                }
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        void loadMod();
        return () => { current = false; };
    }, [id]);

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <Link href="/mods" className="inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">← К модам</Link>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {loading ? (
                <div className="rounded-2xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">Загрузка мода...</div>
            ) : mod ? (
                <>
                    <header className="flex flex-wrap items-center gap-5 rounded-2xl border border-gray-800 bg-gray-900/80 p-6">
                        <EntityImage src={mod.iconUrl} name={mod.name} size={88} />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">Мод #{mod.id}</p>
                            <h1 className="mt-1 text-3xl font-bold text-white">{mod.name}</h1>
                            <p className="mt-1 text-sm text-gray-500">{mod.slug ? `/${mod.slug}` : 'Slug не задан'}</p>
                        </div>
                    </header>
                    {mod.description && <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5"><h2 className="mb-2 text-sm font-semibold text-gray-400">Описание</h2><p className="whitespace-pre-wrap leading-6 text-gray-200">{mod.description}</p></section>}
                    <section className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5"><h2 className="text-sm font-semibold text-gray-400">Modrinth</h2>{mod.modrinthId ? <a href={`https://modrinth.com/mod/${encodeURIComponent(mod.modrinthId)}`} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-blue-300 hover:text-blue-200">{mod.modrinthId}</a> : <p className="mt-2 text-gray-500">Не указан</p>}</div>
                        <div className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5"><h2 className="text-sm font-semibold text-gray-400">CurseForge</h2><p className="mt-2 break-all text-gray-200">{mod.curseforgeId || 'Не указан'}</p></div>
                    </section>
                    <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5">
                        <h2 className="mb-3 text-sm font-semibold text-gray-400">Совместимые версии Minecraft</h2>
                        {mod.mcVersionIds.length ? <div className="flex flex-wrap gap-2">{mod.mcVersionIds.map((versionId) => {
                            const version = minecraftVersions.find((entry) => entry.id === versionId);
                            return <span key={versionId} className="rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm text-gray-200">{version?.releaseVersion || version?.name || `Неизвестная версия (#${versionId})`}</span>;
                        })}</div> : <p className="text-sm text-gray-500">Версии не привязаны</p>}
                    </section>
                </>
            ) : !error ? <p className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Мод не найден</p> : null}
        </div>
    );
}
