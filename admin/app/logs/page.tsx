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

const actionColors: Partial<Record<UserAction, string>> = {
  [UserAction.LOGIN]: "border-blue-500/30 bg-blue-500/10 text-blue-200",
  [UserAction.LOGOUT]: "border-slate-500/30 bg-slate-500/10 text-slate-200",
  [UserAction.REGISTER]:
    "border-violet-500/30 bg-violet-500/10 text-violet-200",
  [UserAction.PASSWORD_CHANGE]:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-200",
  [UserAction.PROFILE_UPDATE]:
    "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
  [UserAction.PURCHASE]:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  [UserAction.PURCHASE_FAILED]: "border-red-500/30 bg-red-500/10 text-red-200",
  [UserAction.REFUND]: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  [UserAction.BALANCE_TOPUP]: "border-teal-500/30 bg-teal-500/10 text-teal-200",
  [UserAction.POST_CREATE]: "border-sky-500/30 bg-sky-500/10 text-sky-200",
  [UserAction.POST_UPDATE]: "border-blue-400/30 bg-blue-400/10 text-blue-100",
  [UserAction.POST_DELETE]:
    "border-orange-500/30 bg-orange-500/10 text-orange-200",
  [UserAction.POST_LIKE]: "border-pink-500/30 bg-pink-500/10 text-pink-200",
  [UserAction.POST_UNLIKE]:
    "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200",
  [UserAction.COMMENT_CREATE]:
    "border-lime-500/30 bg-lime-500/10 text-lime-200",
  [UserAction.COMMENT_DELETE]:
    "border-rose-500/30 bg-rose-500/10 text-rose-200",
  [UserAction.COMMENT_LIKE]: "border-pink-400/30 bg-pink-400/10 text-pink-100",
  [UserAction.COMMENT_UNLIKE]:
    "border-purple-500/30 bg-purple-500/10 text-purple-200",
  [UserAction.BAN]: "border-red-600/30 bg-red-600/10 text-red-200",
  [UserAction.UNBAN]: "border-green-500/30 bg-green-500/10 text-green-200",
  [UserAction.WARN]: "border-yellow-500/30 bg-yellow-500/10 text-yellow-200",
  [UserAction.FRIEND_REQUEST]:
    "border-indigo-400/30 bg-indigo-400/10 text-indigo-100",
  [UserAction.FRIEND_ACCEPT]:
    "border-green-400/30 bg-green-400/10 text-green-100",
  [UserAction.FRIEND_DECLINE]:
    "border-amber-400/30 bg-amber-400/10 text-amber-100",
  [UserAction.FRIEND_BLOCK]: "border-red-400/30 bg-red-400/10 text-red-100",
  [UserAction.FRIEND_REMOVE]:
    "border-orange-400/30 bg-orange-400/10 text-orange-100",
  [UserAction.SERVER_CREATE]: "border-teal-400/30 bg-teal-400/10 text-teal-100",
  [UserAction.SERVER_UPDATE]: "border-cyan-400/30 bg-cyan-400/10 text-cyan-100",
  [UserAction.SERVER_DELETE]: "border-rose-600/30 bg-rose-600/10 text-rose-100",
  [UserAction.SERVER_ACCESS_DENIED]:
    "border-red-700/30 bg-red-700/10 text-red-100",
  [UserAction.SERVER_MOD_ADD]:
    "border-purple-400/30 bg-purple-400/10 text-purple-100",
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

function actionColorOf(log: AdminAuditLogDto): string {
  const outcome = log.details ? Reflect.get(log.details, "outcome") : undefined;
  if (outcome === "failure") {
    return "border-red-500/30 bg-red-500/10 text-red-200";
  }
  return (
    actionColors[log.action] ??
    "border-gray-500/30 bg-gray-500/10 text-gray-200"
  );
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

      <section className="grid gap-x-5 gap-y-4 rounded-2xl border border-gray-800/80 bg-gray-900/60 p-5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(15rem,1fr)_auto]">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium leading-5 text-gray-300">
            Действие
          </span>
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
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium leading-5 text-gray-300">
            ID связанного пользователя
          </span>
          <input
            type="number"
            min={1}
            value={selectedUserId}
            onChange={(event) => setSelectedUserId(event.target.value)}
            placeholder="Например, 42"
            className="w-full rounded-xl border border-gray-700/80 bg-gray-950/70 px-4 py-2.5 text-white outline-none focus:border-blue-500"
          />
        </label>
        <div className="flex flex-wrap items-end gap-3 sm:col-span-2 xl:col-span-1">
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
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300"
        >
          {error}
        </p>
      )}

      <AdminTable tableClassName="min-w-[1100px]">
        <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          <tr className="border-b border-gray-800">
            <th className="px-5 py-4">Дата</th>
            <th className="w-56 whitespace-nowrap px-5 py-4">Действие</th>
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
                  <td className="min-w-56 px-5 py-4">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs ${actionColorOf(log)}`}
                    >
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
