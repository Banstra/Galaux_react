'use client';

import Link from 'next/link';
import { ReactNode, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AdminUserDetailsDto, PaginatedResponseDto } from '@galaux/core-types';
import { EntityImage } from '@/components/EntityImage';
import { RoleBadge } from '@/components/RoleBadge';
import { adminApi } from '@/lib/admin-api';

type UserDetailSection = 'posts' | 'comments' | 'transactions' | 'bans' | 'logs';

interface RecordsSectionProps<T> {
    title: string;
    result: PaginatedResponseDto<T>;
    onPageChange: (page: number) => void;
    renderRecord: (record: T) => ReactNode;
    emptyMessage: string;
}

function RecordsSection<T>({
    title,
    result,
    onPageChange,
    renderRecord,
    emptyMessage,
}: RecordsSectionProps<T>) {
    const pages = Math.max(1, Math.ceil(result.total / result.limit));
    return (
        <section className="space-y-3 rounded-2xl border border-gray-800 bg-gray-900/70 p-5">
            <header className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-white">{title}</h2>
                <span className="rounded-full border border-gray-700 bg-gray-800 px-2.5 py-1 text-xs text-gray-400">{result.total}</span>
            </header>
            {result.data.length === 0 ? (
                <p className="py-5 text-center text-sm text-gray-500">{emptyMessage}</p>
            ) : (
                <div className="divide-y divide-gray-800">
                    {result.data.map(renderRecord)}
                </div>
            )}
            {pages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-800 pt-3">
                    <button disabled={result.page <= 1} onClick={() => onPageChange(result.page - 1)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 disabled:opacity-40">Назад</button>
                    <span className="text-xs text-gray-500">{result.page} / {pages}</span>
                    <button disabled={result.page >= pages} onClick={() => onPageChange(result.page + 1)} className="rounded-lg border border-gray-700 bg-gray-800/70 px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700 disabled:opacity-40">Вперёд</button>
                </div>
            )}
        </section>
    );
}

function dateLabel(value: string | null): string {
    return value ? new Date(value).toLocaleString('ru-RU') : '—';
}

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить информацию о пользователе';
}

export default function UserDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const userId = Number(id);
    const invalidId = !Number.isInteger(userId) || userId < 1;
    const [details, setDetails] = useState<AdminUserDetailsDto | null>(null);
    const [pages, setPages] = useState<Record<UserDetailSection, number>>({
        posts: 1,
        comments: 1,
        transactions: 1,
        bans: 1,
        logs: 1,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        const query = new URLSearchParams({
            postsPage: String(pages.posts),
            commentsPage: String(pages.comments),
            transactionsPage: String(pages.transactions),
            bansPage: String(pages.bans),
            logsPage: String(pages.logs),
        });
        const loadDetails = async () => {
            try {
                const result = await adminApi.get<AdminUserDetailsDto>(`/admin/users/${userId}?${query}`);
                if (current) setDetails(result);
            } catch (requestError) {
                if (current) setError(messageOf(requestError));
            } finally {
                if (current) setLoading(false);
            }
        };
        if (!invalidId) void loadDetails();
        return () => { current = false; };
    }, [invalidId, pages, userId]);

    const changePage = (section: UserDetailSection, page: number) => {
        setLoading(true);
        setError(null);
        setPages((current) => ({ ...current, [section]: page }));
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <Link href="/users" className="inline-flex items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">← К пользователям</Link>
            {invalidId && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">Некорректный ID пользователя</p>}
            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}
            {loading && details && <p className="text-xs text-gray-500">Обновляем связанные записи...</p>}
            {invalidId ? null : loading && !details ? (
                <div className="rounded-2xl border border-gray-800 bg-gray-900 p-12 text-center text-gray-400">Загрузка профиля...</div>
            ) : details ? (
                <>
                    <section className="rounded-2xl border border-gray-800 bg-gray-900/80 p-6 shadow-lg shadow-black/10">
                        <div className="flex flex-wrap items-start gap-5">
                            <EntityImage src={details.user.customs?.avatarUrl} name={details.user.displayName || details.user.username} shape="circle" size={88} />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="text-2xl font-bold text-white">{details.user.displayName || details.user.username}</h1>
                                    <span className={`rounded-full border px-2.5 py-1 text-xs ${details.user.isOnline ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>{details.user.isOnline ? 'В сети' : 'Оффлайн'}</span>
                                    {details.account.isBanned && <span className="rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs text-red-300">Заблокирован</span>}
                                </div>
                                <p className="mt-1 text-sm text-gray-500">@{details.user.username} · ID {details.user.id}</p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {details.user.roles.map((role) => <RoleBadge key={role} role={role} />)}
                                </div>
                            </div>
                            <div className="rounded-xl border border-gray-800 bg-gray-950/60 px-5 py-3 text-right">
                                <p className="text-xs text-gray-500">Баланс</p>
                                <p className="mt-1 text-xl font-semibold tabular-nums text-emerald-300">{details.user.balance} ₽</p>
                            </div>
                        </div>
                        <div className="mt-6 grid gap-4 border-t border-gray-800 pt-5 sm:grid-cols-2 xl:grid-cols-4">
                            <div><p className="text-xs text-gray-500">Email</p><p className="mt-1 break-all text-sm text-gray-200">{details.user.email}</p></div>
                            <div><p className="text-xs text-gray-500">Создан</p><p className="mt-1 text-sm text-gray-200">{dateLabel(details.user.createdAt)}</p></div>
                            <div><p className="text-xs text-gray-500">Последний визит</p><p className="mt-1 text-sm text-gray-200">{dateLabel(details.account.lastSeen)}</p></div>
                            <div><p className="text-xs text-gray-500">Minecraft UUID</p><p className="mt-1 break-all font-mono text-xs text-gray-300">{details.account.minecraftUuid || '—'}</p></div>
                            <div><p className="text-xs text-gray-500">Telegram</p><p className="mt-1 break-all text-sm text-gray-200">{details.user.telegramLink || '—'}</p></div>
                            <div><p className="text-xs text-gray-500">Discord</p><p className="mt-1 break-all text-sm text-gray-200">{details.user.discordLink || '—'}</p></div>
                            <div><p className="text-xs text-gray-500">Активный баннер</p><p className="mt-1 text-sm text-gray-200">{details.user.customs?.activeBannerId ?? '—'}</p></div>
                            <div><p className="text-xs text-gray-500">Обновлён</p><p className="mt-1 text-sm text-gray-200">{dateLabel(details.account.updatedAt)}</p></div>
                        </div>
                        {details.user.profileInfo && <p className="mt-5 whitespace-pre-wrap border-t border-gray-800 pt-4 text-sm leading-6 text-gray-300">{details.user.profileInfo}</p>}
                        {details.user.customs?.bio && <p className="mt-3 whitespace-pre-wrap text-sm text-gray-400">{details.user.customs.bio}</p>}
                        {details.user.badges.length > 0 && (
                            <div className="mt-5 border-t border-gray-800 pt-4">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Бейджи</p>
                                <div className="flex flex-wrap gap-2">
                                    {details.user.badges.map((badge) => (
                                        <span key={`${badge.id}-${badge.awardedAt}`} title={badge.description ?? badge.name} className="inline-flex items-center gap-2 rounded-full border border-gray-700 bg-gray-800/70 py-1 pl-1 pr-3 text-xs text-gray-200">
                                            <EntityImage src={badge.iconUrl} name={badge.name} size={24} shape="circle" />
                                            {badge.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>

                    {details.posts && <RecordsSection title="Посты" result={details.posts} onPageChange={(page) => changePage('posts', page)} emptyMessage="Постов пока нет" renderRecord={(post) => (
                        <article key={post.id} className="py-4 first:pt-1">
                            <div className="flex items-start justify-between gap-3"><h3 className="font-medium text-white">{post.title}</h3><span className="shrink-0 text-xs text-gray-500">{dateLabel(post.createdAt)}</span></div>
                            <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-gray-400">{post.content}</p>
                            <p className="mt-2 text-xs text-gray-600">#{post.id} · {post.likesCount} лайков{post.serverId ? ` · сервер #${post.serverId}` : ''}</p>
                        </article>
                    )} />}

                    <div className="grid gap-5 xl:grid-cols-2">
                        <RecordsSection title="Транзакции" result={details.transactions} onPageChange={(page) => changePage('transactions', page)} emptyMessage="Транзакций нет" renderRecord={(transaction) => (
                            <article key={transaction.id} className="flex items-start justify-between gap-3 py-3 first:pt-1">
                                <div><p className="font-medium text-white">{transaction.productName}</p><p className="mt-1 text-xs text-gray-500">#{transaction.id} · {dateLabel(transaction.createdAt)}</p></div>
                                <div className="text-right"><p className="font-semibold tabular-nums text-gray-200">{transaction.amount} ₽</p><p className="mt-1 text-xs text-gray-500">{transaction.status}</p></div>
                            </article>
                        )} />
                        <RecordsSection title="Комментарии" result={details.comments} onPageChange={(page) => changePage('comments', page)} emptyMessage="Комментариев нет" renderRecord={(comment) => (
                            <article key={comment.id} className="py-3 first:pt-1">
                                <p className="line-clamp-3 whitespace-pre-wrap text-sm text-gray-300">{comment.content}</p>
                                <p className="mt-2 text-xs text-gray-500">#{comment.id} · пост #{comment.postId} · {comment.status} · {dateLabel(comment.createdAt)}</p>
                            </article>
                        )} />
                        <RecordsSection title="Баны" result={details.bans} onPageChange={(page) => changePage('bans', page)} emptyMessage="Банов нет" renderRecord={(ban) => (
                            <article key={ban.id} className="py-3 first:pt-1">
                                <p className="font-medium text-white">{ban.server.name}</p>
                                <p className="mt-1 text-sm text-gray-400">{ban.cause || 'Причина не указана'}</p>
                                <p className="mt-2 text-xs text-gray-500">{dateLabel(ban.banTimeStart)} — {dateLabel(ban.banTimeEnd)}</p>
                            </article>
                        )} />
                        <RecordsSection title="Журнал действий" result={details.logs} onPageChange={(page) => changePage('logs', page)} emptyMessage="Записей в журнале нет" renderRecord={(log) => (
                            <article key={log.id} className="py-3 first:pt-1">
                                <div className="flex items-start justify-between gap-3"><p className="font-medium text-gray-200">{log.action}</p><span className="shrink-0 text-xs text-gray-500">{dateLabel(log.createdAt)}</span></div>
                                <p className="mt-1 text-xs text-gray-500">IP: {log.ipAddress || '—'}</p>
                                {log.details && <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-gray-950/70 p-2 text-xs text-gray-400">{JSON.stringify(log.details, null, 2)}</pre>}
                            </article>
                        )} />
                    </div>
                </>
            ) : !error ? (
                <div className="rounded-2xl border border-gray-800 bg-gray-900 p-10 text-center text-gray-500">Пользователь не найден</div>
            ) : null}
        </div>
    );
}
