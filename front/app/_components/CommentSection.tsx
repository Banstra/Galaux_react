'use client';

import { useState, useEffect } from 'react';
import { Send, Trash2, Loader2, MessageCircle, Heart } from 'lucide-react';
import { fetchAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store/useAuthStore';
import type { CommentDto } from '@galaux/core-types';

type Comment = CommentDto;

export default function CommentSection({
                                         postId,
                                         initialCount = 0,
                                       }: {
  postId: number;
  initialCount?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [likingComments, setLikingComments] = useState<Set<number>>(new Set());

  const currentUser = useAuthStore((s) => s.user);

  // Загружаем комментарии только при открытии секции
  useEffect(() => {
    if (isOpen && comments.length === 0) {
      setLoading(true);
      fetchAPI(`/comment/post/${postId}`)
          .then((data) => {
            const list = Array.isArray(data) ? data : (data.data || []);
            setComments(list);
          })
          .catch((err) => {
            // Мягкий фолбэк: если пост не найден (демо) или эндпоинт ещё не готов, просто показываем пустоту
            console.warn('Не удалось загрузить комментарии:', err);
            setComments([]);
          })
          .finally(() => setLoading(false));
    }
  }, [isOpen, postId, comments.length]);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;

    setSubmitting(true);
    try {
      const created = await fetchAPI(`/comment/${postId}`, {
        method: 'POST',
        body: JSON.stringify({ content: newComment }),
      });

      setComments((prev) => [created, ...prev]);
      setNewComment('');
    } catch (err) {
      console.error('Ошибка отправки комментария:', err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!confirm('Удалить этот комментарий?')) return;
    try {
      await fetchAPI(`/comment/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      console.error('Ошибка удаления:', err);
    }
  }

  async function handleToggleLike(commentId: number) {
    const comment = comments.find((item) => item.id === commentId);
    if (!currentUser || !comment || likingComments.has(commentId)) return;

    setLikingComments((previous) => new Set(previous).add(commentId));
    setComments((previous) =>
      previous.map((item) =>
        item.id === commentId
          ? {
              ...item,
              isLikedByMe: !item.isLikedByMe,
              likesCount: Math.max(
                0,
                item.likesCount + (item.isLikedByMe ? -1 : 1),
              ),
            }
          : item,
      ),
    );

    try {
      const result = await fetchAPI(`/comment/${commentId}/like`, {
        method: 'POST',
      });
      if (typeof result?.liked !== 'boolean') {
        throw new Error('Invalid comment-like response');
      }

      setComments((previous) =>
        previous.map((item) => {
          if (item.id !== commentId) return item;
          const countDelta =
            result.liked === comment.isLikedByMe
              ? 0
              : result.liked
                ? 1
                : -1;
          return {
            ...item,
            isLikedByMe: result.liked,
            likesCount: Math.max(0, comment.likesCount + countDelta),
          };
        }),
      );
    } catch (error) {
      setComments((previous) =>
        previous.map((item) =>
          item.id === commentId
            ? {
                ...item,
                isLikedByMe: comment.isLikedByMe,
                likesCount: comment.likesCount,
              }
            : item,
        ),
      );
      console.error('Ошибка переключения лайка:', error);
    } finally {
      setLikingComments((previous) => {
        const next = new Set(previous);
        next.delete(commentId);
        return next;
      });
    }
  }

  function timeAgo(iso: string) {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'только что';
    if (m < 60) return `${m} мин назад`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} ч назад`;
    return `${Math.floor(h / 24)} дн назад`;
  }

  return (
      <div className="mt-4 border-t border-white/5 pt-4">
        {/* Кнопка переключения */}
        <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-neon transition-colors mb-4"
        >
          <MessageCircle size={16} />
          <span>
          {isOpen ? 'Скрыть комментарии' : `Комментарии (${initialCount})`}
        </span>
        </button>

        {/* Раскрывающаяся секция */}
        {isOpen && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
              {/* Форма добавления */}
              <form onSubmit={handleAddComment} className="flex gap-3">
                <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Написать комментарий..."
                    className="field flex-1 !py-2 text-sm"
                    disabled={submitting}
                />
                <button
                    type="submit"
                    disabled={!newComment.trim() || submitting}
                    className="btn-neon !px-3 !py-2 disabled:opacity-50"
                >
                  {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                  ) : (
                      <Send size={16} />
                  )}
                </button>
              </form>

              {/* Список комментариев */}
              {loading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 size={20} className="text-neon animate-spin" />
                  </div>
              ) : comments.length === 0 ? (
                  <p className="text-center text-sm text-slate-500 py-2">
                    Пока нет комментариев. Будьте первым!
                  </p>
              ) : (
                  <div className="space-y-3">
                    {comments.map((c) => {
                      const isOwner = currentUser?.id === c.author.id;
                      return (
                          <div
                              key={c.id}
                              className="group flex gap-3 rounded-xl bg-white/[0.02] p-3 border border-white/5"
                          >
                            <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br from-grape/30 to-neon/30 flex items-center justify-center font-display text-xs text-white">
                              {c.author.username[0]?.toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-200">
                          {c.author.username}
                        </span>
                                <span className="text-xs text-slate-500">
                          {timeAgo(c.createdAt)}
                        </span>
                              </div>
                              <p className="text-sm text-slate-300 mt-1 break-words">
                                {c.content}
                              </p>
                            </div>
                            {currentUser && (
                              <button
                                onClick={() => handleToggleLike(c.id)}
                                disabled={likingComments.has(c.id)}
                                aria-label={
                                  c.isLikedByMe
                                    ? 'Убрать лайк'
                                    : 'Поставить лайк'
                                }
                                aria-pressed={c.isLikedByMe}
                                className={`flex items-center gap-1 self-start p-1 text-xs transition-colors disabled:opacity-50 ${
                                  c.isLikedByMe
                                    ? 'text-coral'
                                    : 'text-slate-500 hover:text-coral'
                                }`}
                              >
                                <Heart
                                  size={14}
                                  fill={c.isLikedByMe ? 'currentColor' : 'none'}
                                />
                                <span>{c.likesCount}</span>
                              </button>
                            )}
                            {isOwner && (
                                <button
                                    onClick={() => handleDeleteComment(c.id)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-coral p-1"
                                    title="Удалить комментарий"
                                >
                                  <Trash2 size={14} />
                                </button>
                            )}
                          </div>
                      );
                    })}
                  </div>
              )}
            </div>
        )}
      </div>
  );
}