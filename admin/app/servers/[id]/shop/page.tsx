'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ProductStatus, ServerShopDetailsDto } from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { adminApi } from '@/lib/admin-api';

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить магазин';
}

function productStatusLabel(status: ProductStatus): string {
    return status === ProductStatus.IN_STOCK ? 'В наличии' : 'Нет в наличии';
}

export default function ServerShopPage() {
    const { id } = useParams<{ id: string }>();
    const [shop, setShop] = useState<ServerShopDetailsDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        const loadShop = async () => {
            try {
                const result = await adminApi.get<ServerShopDetailsDto>(`/server/${id}/shop`);
                if (current) setShop(result);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        void loadShop();
        return () => { current = false; };
    }, [id]);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <Link href={`/servers/${id}`} className="inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">← К серверу</Link>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {loading ? (
                <div className="rounded-2xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">Загрузка магазина...</div>
            ) : shop ? (
                <>
                    <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-gray-800 bg-gray-900/80 p-6">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">Магазин #{shop.id} · Сервер #{shop.serverId}</p>
                            <h1 className="mt-2 text-3xl font-bold text-white">{shop.serverName}</h1>
                            <p className="mt-2 text-sm text-gray-400">Товары магазина</p>
                        </div>
                        <span className={`rounded-full border px-3 py-1.5 text-sm ${shop.isActive ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>
                            {shop.isActive ? 'Магазин активен' : 'Магазин отключён'}
                        </span>
                    </header>
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-white">Товары</h2>
                            <span className="text-sm text-gray-500">{shop.products.length} позиций</span>
                        </div>
                        {shop.products.length ? (
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                {shop.products.map((product) => (
                                    <article key={product.id} className="flex gap-4 rounded-2xl border border-gray-800 bg-gray-900/70 p-4">
                                        <EntityImage src={product.iconUrl} name={product.name} size={64} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="font-semibold text-white">{product.name}</h3>
                                                <span className={`shrink-0 rounded-full border px-2 py-1 text-[10px] ${product.status === ProductStatus.IN_STOCK ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>
                                                    {productStatusLabel(product.status)}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-lg font-semibold tabular-nums text-blue-200">{product.price.toFixed(2)}</p>
                                            {product.description && <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-5 text-gray-400">{product.description}</p>}
                                            <p className="mt-3 text-xs text-gray-600">Товар #{product.id}</p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <p className="rounded-2xl border border-dashed border-gray-800 bg-gray-900/60 p-10 text-center text-sm text-gray-500">В магазине пока нет товаров.</p>
                        )}
                    </section>
                </>
            ) : !error ? (
                <p className="rounded-2xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Магазин не найден.</p>
            ) : null}
        </div>
    );
}
