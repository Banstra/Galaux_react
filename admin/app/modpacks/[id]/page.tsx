'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ModpackDto } from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { adminApi } from '@/lib/admin-api';

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить модпак';
}

export default function ModpackDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const [modpack, setModpack] = useState<ModpackDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        const loadModpack = async () => {
            try {
                const result = await adminApi.get<ModpackDto>(`/modpack/${id}`);
                if (current) setModpack(result);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        void loadModpack();
        return () => { current = false; };
    }, [id]);

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <Link href="/modpacks" className="inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">← К модпакам</Link>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {loading ? (
                <div className="rounded-2xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">Загрузка модпака...</div>
            ) : modpack ? (
                <>
                    <header className="flex flex-wrap items-center gap-5 rounded-2xl border border-gray-800 bg-gray-900/80 p-6">
                        <EntityImage src={modpack.iconUrl} name={modpack.name} size={96} />
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">Модпак #{modpack.id}</p>
                            <h1 className="mt-1 text-3xl font-bold text-white">{modpack.name}</h1>
                            <p className="mt-2 text-sm text-gray-400">Minecraft {modpack.mcVersion} · версия {modpack.version}</p>
                        </div>
                        <div className="rounded-xl border border-gray-800 bg-gray-950/60 px-4 py-3 text-center">
                            <p className="text-2xl font-semibold text-white">{modpack.mods.length}</p>
                            <p className="text-xs text-gray-500">модов</p>
                        </div>
                    </header>
                    {modpack.description && <section className="rounded-2xl border border-gray-800 bg-gray-900/70 p-5"><h2 className="mb-2 text-sm font-semibold text-gray-400">Описание</h2><p className="whitespace-pre-wrap leading-6 text-gray-200">{modpack.description}</p></section>}
                    <section className="space-y-3">
                        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-white">Состав модпака</h2><span className="text-sm text-gray-500">{modpack.mods.length} модов</span></div>
                        {modpack.mods.length ? (
                            <div className="grid gap-3 md:grid-cols-2">
                                {modpack.mods.map((mod) => (
                                    <Link key={mod.id} href={`/mods/${mod.id}`} className="flex items-center gap-4 rounded-xl border border-gray-800 bg-gray-900/70 p-4 transition-colors hover:border-gray-700 hover:bg-gray-900">
                                        <EntityImage src={mod.iconUrl} name={mod.name} size={48} />
                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate font-medium text-white">{mod.name}</h3>
                                            <p className="mt-1 truncate text-xs text-gray-500">{mod.slug || `Мод #${mod.id}`}</p>
                                        </div>
                                        <span className="shrink-0 rounded-md border border-gray-700 bg-gray-800 px-2 py-1 font-mono text-xs text-gray-300">v{mod.version}</span>
                                    </Link>
                                ))}
                            </div>
                        ) : <p className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-gray-500">В модпаке пока нет модов</p>}
                    </section>
                </>
            ) : !error ? <p className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Модпак не найден</p> : null}
        </div>
    );
}
