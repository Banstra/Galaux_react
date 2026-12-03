'use client';

import { useEffect, useState } from 'react';
import { PostDto } from '@galaux/core-types';
import { adminApi } from '@/lib/admin-api';

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

export default function PostsPage() {
    const [posts, setPosts] = useState<PostDto[]>([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    useEffect(() => {
        let current = true;
        const load = async () => {
            try {
                const result = await adminApi.get<PostDto[]>(`/post?page=${page}&limit=${limit}`);
                if (current) setPosts(result);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        void load();
        return () => { current = false; };
    }, [page]);

    const deletePost = async (post: PostDto) => {
        if (!window.confirm(`Удалить пост «${post.title}»?`)) return;
        setError(null);
        try {
            await adminApi.delete(`/post/${post.id}`);
            setPosts((current) => current.filter((entry) => entry.id !== post.id));
        } catch (requestError) {
            setError(messageOf(requestError));
        }
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header><h2 className="text-3xl font-bold text-white">Посты</h2><p className="mt-2 text-gray-400">Просмотр публикаций и удаление нарушающего контента.</p></header>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            <div className="space-y-4">
                {loading ? <div className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-400">Загрузка...</div>
                    : posts.length === 0 ? <div className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Посты не найдены</div>
                        : posts.map((post) => (
                            <article key={post.id} className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <h3 className="text-lg font-semibold text-white">{post.title}</h3>
                                        <p className="mt-1 text-xs text-gray-500">
                                            {post.author.displayName || post.author.username} · {new Date(post.createdAt).toLocaleString('ru-RU')} · {post.likesCount} лайков
                                            {post.serverId ? ` · сервер #${post.serverId}` : ''}
                                        </p>
                                    </div>
                                    <button onClick={() => void deletePost(post)} className="shrink-0 rounded-lg bg-red-900/30 px-3 py-2 text-sm text-red-300 hover:bg-red-900/60">Удалить</button>
                                </div>
                                <p className="mt-4 whitespace-pre-wrap text-sm text-gray-300">{post.content}</p>
                            </article>
                        ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900 p-4">
                <button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current - 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Назад</button>
                <span className="text-sm text-gray-400">Страница {page}</span>
                <button disabled={posts.length < limit || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current + 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Вперёд</button>
            </div>
        </div>
    );
}
