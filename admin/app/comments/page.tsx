'use client';

import { useEffect, useState } from 'react';
import { AdminCommentDto, CommentStatus, PaginatedResponseDto } from '@galaux/core-types';
import { AdminSelect } from '@/components/AdminSelect';
import { adminApi } from '@/lib/admin-api';

const statusNames: Record<CommentStatus, string> = {
    [CommentStatus.PENDING]: 'На модерации',
    [CommentStatus.APPROVED]: 'Одобрен',
    [CommentStatus.DECLINED]: 'Отклонён',
};

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

export default function CommentsPage() {
    const [comments, setComments] = useState<AdminCommentDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [savingId, setSavingId] = useState<number | null>(null);
    const limit = 20;

    useEffect(() => {
        let current = true;
        const query = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (status) query.set('status', status);
        const load = async () => {
            try {
                const result = await adminApi.get<PaginatedResponseDto<AdminCommentDto>>(`/admin/comments?${query}`);
                if (current) {
                    setComments(result.data);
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
    }, [page, status]);

    const updateStatus = async (comment: AdminCommentDto, nextStatus: CommentStatus) => {
        setSavingId(comment.id);
        setError(null);
        try {
            const updated = await adminApi.patch<AdminCommentDto>(`/admin/comments/${comment.id}/status`, { status: nextStatus });
            if (status && status !== nextStatus) {
                setComments((current) => current.filter((entry) => entry.id !== comment.id));
                setTotal((current) => Math.max(0, current - 1));
            } else {
                setComments((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
            }
        } catch (requestError) {
            setError(messageOf(requestError));
        } finally {
            setSavingId(null);
        }
    };

    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div><h2 className="text-3xl font-bold text-white">Комментарии</h2><p className="mt-2 text-gray-400">Модерация комментариев · {total}</p></div>
                <AdminSelect value={status} onChange={(event) => { setLoading(true); setError(null); setStatus(event.target.value); setPage(1); }}>
                    <option value="">Все статусы</option>
                    {Object.values(CommentStatus).map((value) => <option key={value} value={value}>{statusNames[value]}</option>)}
                </AdminSelect>
            </header>
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            <div className="space-y-3">
                {loading ? <div className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-400">Загрузка...</div>
                    : comments.length === 0 ? <div className="rounded-xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Комментарии не найдены</div>
                        : comments.map((comment) => (
                            <article key={comment.id} className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm text-gray-400">
                                            {comment.author.displayName || comment.author.username} · пост #{comment.postId} · {new Date(comment.createdAt).toLocaleString('ru-RU')}
                                        </div>
                                        <p className="mt-3 whitespace-pre-wrap text-gray-200">{comment.content}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-400">{statusNames[comment.status]}</span>
                                        <AdminSelect compact aria-label={`Статус комментария ${comment.id}`} disabled={savingId === comment.id} value={comment.status} onChange={(event) => void updateStatus(comment, event.target.value as CommentStatus)}>
                                            {Object.values(CommentStatus).map((value) => <option key={value} value={value}>{statusNames[value]}</option>)}
                                        </AdminSelect>
                                    </div>
                                </div>
                            </article>
                        ))}
            </div>
            <div className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900 p-4">
                <button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current - 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Назад</button>
                <span className="text-sm text-gray-400">Страница {page} из {pageCount}</span>
                <button disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current + 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Вперёд</button>
            </div>
        </div>
    );
}
