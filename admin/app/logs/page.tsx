"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AdminAuditLogDto,
  PaginatedResponseDto,
  UserAction,
} from "@galaux/core-types";
import { AdminTable } from "@/components/AdminTable";
import { adminApi } from "@/lib/admin-api";

const actionNames: Partial<Record<UserAction, string>> = {
  [UserAction.LOGIN]: "Вход",
  [UserAction.LOGOUT]: "Выход",
  [UserAction.REGISTER]: "Регистрация",
  [UserAction.PASSWORD_CHANGE]: "Смена пароля",
  [UserAction.PROFILE_UPDATE]: "Изменение профиля",
  [UserAction.PURCHASE]: "Покупка",
  [UserAction.PURCHASE_FAILED]: "Ошибка покупки",
  [UserAction.REFUND]: "Возврат",
  [UserAction.BALANCE_TOPUP]: "Пополнение баланса",
  [UserAction.POST_CREATE]: "Создание поста",
  [UserAction.POST_UPDATE]: "Изменение поста",
  [UserAction.POST_DELETE]: "Удаление поста",
  [UserAction.POST_LIKE]: "Лайк поста",
  [UserAction.POST_UNLIKE]: "Снятие лайка поста",
  [UserAction.COMMENT_CREATE]: "Создание комментария",
  [UserAction.COMMENT_DELETE]: "Удаление комментария",
  [UserAction.COMMENT_LIKE]: "Лайк комментария",
  [UserAction.COMMENT_UNLIKE]: "Снятие лайка комментария",
  [UserAction.BAN]: "Блокировка",
  [UserAction.UNBAN]: "Снятие блокировки",
  [UserAction.WARN]: "Предупреждение",
  [UserAction.FRIEND_REQUEST]: "Запрос в друзья",
  [UserAction.FRIEND_ACCEPT]: "Принятие запроса в друзья",
  [UserAction.FRIEND_DECLINE]: "Отклонение запроса в друзья",
  [UserAction.FRIEND_BLOCK]: "Блокировка пользователя",
  [UserAction.FRIEND_REMOVE]: "Удаление из друзей",
  [UserAction.SERVER_CREATE]: "Создание сервера",
  [UserAction.SERVER_UPDATE]: "Изменение сервера",
  [UserAction.SERVER_DELETE]: "Удаление сервера",
  [UserAction.SERVER_ACCESS_DENIED]: "Отказ в доступе к серверу",
  [UserAction.SERVER_MOD_ADD]: "Добавление мода на сервер",
};

function messageOf(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Не удалось загрузить журнал аудита";
}

function actorIdOf(log: AdminAuditLogDto): number | null {
  const actorUserId = log.details
    ? Reflect.get(log.details, "actorUserId")
    : null;
  return typeof actorUserId === "number" ? actorUserId : log.userId;
}

export default function LogsPage() {
  const [logs, setLogs] = useState<AdminAuditLogDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [selectedAction, setSelectedAction] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [appliedAction, setAppliedAction] = useState("");
  const [appliedUserId, setAppliedUserId] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  useEffect(() => {
    let current = true;
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (appliedAction) query.set("action", appliedAction);
    if (appliedUserId) query.set("userId", appliedUserId);

    const load = async () => {
      try {
        const result = await adminApi.get<
          PaginatedResponseDto<AdminAuditLogDto>
        >(`/admin/logs?${query}`);
        if (current) {
          setLogs(result.data);
          setTotal(result.total);
        }
      } catch (requestError) {
        if (current) setError(messageOf(requestError));
      } finally {
        if (current) setLoading(false);
      }
    };

    void load();
    return () => {
      current = false;
    };
  }, [page, appliedAction, appliedUserId, reloadVersion]);

  const applyFilters = () => {
    const userId = selectedUserId.trim();
    if (
      userId &&
      (!/^\d+$/.test(userId) ||
        !Number.isSafeInteger(Number(userId)) ||
        Number(userId) < 1 ||
        Number(userId) > 2147483647)
    ) {
      setError("Введите положительный ID пользователя");
      return;
    }

    setError(null);
    setLoading(true);
    setPage(1);
    setAppliedAction(selectedAction);
    setAppliedUserId(userId);
    setReloadVersion((version) => version + 1);
  };

  const clearFilters = () => {
    setSelectedAction("");
    setSelectedUserId("");
    setAppliedAction("");
    setAppliedUserId("");
    setError(null);
    setLoading(true);
    setPage(1);
    setReloadVersion((version) => version + 1);
  };

  const pageCount = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <h2 className="text-3xl font-bold text-white">Журнал аудита</h2>
        <p className="mt-2 text-gray-400">
          Действия пользователей и администраторов · {total} записей
        </p>
      </header>

      <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-gray-800/80 bg-gray-900/60 p-4">
        <label className="min-w-60 flex-1 space-y-1 text-sm text-gray-400">
          Действие
          <select
            value={selectedAction}
            onChange={(event) => setSelectedAction(event.target.value)}
            className="w-full rounded-xl border border-gray-700/80 bg-gray-950/70 px-4 py-2.5 text-white outline-none focus:border-blue-500"
          >
            <option value="">Все действия</option>
            {Object.values(UserAction).map((action) => (
              <option key={action} value={action}>
                {actionNames[action] ?? action}
              </option>
            ))}
          </select>
        </label>
        <label className="w-56 space-y-1 text-sm text-gray-400">
          ID связанного пользователя
          <input
            type="number"
            min={1}
            value={selectedUserId}
            onChange={(event) => setSelectedUserId(event.target.value)}
            placeholder="Например, 42"
            className="w-full rounded-xl border border-gray-700/80 bg-gray-950/70 px-4 py-2.5 text-white outline-none focus:border-blue-500"
          />
        </label>
        <button
          type="button"
          onClick={applyFilters}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-white hover:bg-blue-500"
        >
          Применить
        </button>
        <button
          type="button"
          onClick={clearFilters}
          className="rounded-lg border border-gray-700 bg-gray-800 px-4 py-2.5 text-gray-200 hover:bg-gray-700"
        >
          Сбросить
        </button>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300"
        >
          {error}
        </p>
      )}

      <AdminTable>
        <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          <tr className="border-b border-gray-800">
            <th className="px-5 py-4">Дата</th>
            <th className="px-5 py-4">Действие</th>
            <th className="px-5 py-4">Инициатор</th>
            <th className="px-5 py-4">Пользователь</th>
            <th className="px-5 py-4">IP</th>
            <th className="px-5 py-4">Детали</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800">
          {loading ? (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                Загрузка журнала...
              </td>
            </tr>
          ) : logs.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                Записи не найдены
              </td>
            </tr>
          ) : (
            logs.map((log) => {
              const actorId = actorIdOf(log);
              return (
                <tr
                  key={log.id}
                  className="align-top transition-colors hover:bg-white/[0.025]"
                >
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-400">
                    {new Date(log.createdAt).toLocaleString("ru-RU")}
                    <div className="mt-1 font-mono text-gray-600">
                      #{log.id}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs text-blue-200">
                      {actionNames[log.action] ?? log.action}
                    </span>
                    <div className="mt-2 font-mono text-[10px] text-gray-600">
                      {log.action}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-200">
                    {actorId ? (
                      <Link
                        href={`/users/${actorId}`}
                        className="text-blue-300 hover:text-blue-200"
                      >
                        ID {actorId}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-200">
                    {log.user ? (
                      <Link
                        href={`/users/${log.user.id}`}
                        className="text-white hover:text-blue-300"
                      >
                        {log.user.displayName || log.user.username}
                        <span className="mt-1 block text-xs text-gray-500">
                          ID {log.user.id} · @{log.user.username}
                        </span>
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-gray-400">
                    {log.ipAddress ?? "—"}
                  </td>
                  <td className="max-w-sm px-5 py-4 text-xs text-gray-400">
                    <details>
                      <summary className="cursor-pointer text-blue-300 hover:text-blue-200">
                        Показать
                      </summary>
                      <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-gray-950 p-3">
                        {JSON.stringify(log.details, null, 2) ?? "—"}
                      </pre>
                      {log.userAgent && (
                        <p className="mt-2 break-all text-gray-500">
                          User-Agent: {log.userAgent}
                        </p>
                      )}
                    </details>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </AdminTable>

      <div className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900 p-4">
        <button
          disabled={page <= 1 || loading}
          onClick={() => {
            setLoading(true);
            setError(null);
            setPage((current) => current - 1);
          }}
          className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40"
        >
          Назад
        </button>
        <span className="text-sm text-gray-400">
          Страница {page} из {pageCount}
        </span>
        <button
          disabled={page >= pageCount || loading}
          onClick={() => {
            setLoading(true);
            setError(null);
            setPage((current) => current + 1);
          }}
          className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40"
        >
          Вперёд
        </button>
      </div>
    </div>
  );
}
