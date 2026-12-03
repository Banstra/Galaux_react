'use client';

import { useEffect, useMemo, useState } from 'react';
import { AdminTransactionDto, PaginatedResponseDto, TransactionStatus } from '@galaux/core-types';
import { AdminSelect } from '@/components/AdminSelect';
import { AdminTable } from '@/components/AdminTable';
import { adminApi } from '@/lib/admin-api';

const statusNames: Record<TransactionStatus, string> = {
    [TransactionStatus.PENDING]: 'В ожидании',
    [TransactionStatus.SUCCESS]: 'Успешно',
    [TransactionStatus.FAILED]: 'Ошибка',
    [TransactionStatus.REFUNDED]: 'Возвращена',
};

function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'Не удалось загрузить транзакции';
}

export default function TransactionsPage() {
    const [transactions, setTransactions] = useState<AdminTransactionDto[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const limit = 20;

    useEffect(() => {
        let current = true;
        const query = new URLSearchParams({ page: String(page), limit: String(limit) });
        if (status) query.set('status', status);
        const load = async () => {
            try {
                const result = await adminApi.get<PaginatedResponseDto<AdminTransactionDto>>(`/admin/transactions?${query}`);
                if (current) {
                    setTransactions(result.data);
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

    const visibleTransactions = useMemo(() => {
        const query = search.trim().toLowerCase();
        return query
            ? transactions.filter((transaction) =>
                  `${transaction.id} ${transaction.user.username} ${transaction.productName}`
                      .toLowerCase()
                      .includes(query),
              )
            : transactions;
    }, [search, transactions]);

    const exportCsv = () => {
        const rows = [
            ['ID', 'Пользователь', 'Товар', 'Сумма', 'Статус', 'Дата', 'Платёжный ID'],
            ...visibleTransactions.map((transaction) => [
                String(transaction.id),
                transaction.user.username,
                transaction.productName,
                String(transaction.amount),
                transaction.status,
                new Date(transaction.createdAt).toISOString(),
                transaction.externalPaymentId ?? '',
            ]),
        ];
        const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n');
        const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `galaux-transactions-page-${page}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-white">Транзакции</h2>
                    <p className="mt-2 text-gray-400">История платежей · {total} записей</p>
                </div>
                <button onClick={exportCsv} disabled={!visibleTransactions.length} className="rounded-lg border border-gray-700 bg-gray-800 px-4 py-2 text-white hover:bg-gray-700 disabled:opacity-40">Экспорт текущей страницы CSV</button>
            </header>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-800/80 bg-gray-900/60 p-3">
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Фильтр ID, пользователя или товара" className="min-w-64 flex-1 rounded-xl border border-gray-700/80 bg-gray-950/70 px-4 py-2.5 text-sm text-white outline-none transition-colors placeholder:text-gray-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
                <AdminSelect value={status} onChange={(event) => { setLoading(true); setError(null); setStatus(event.target.value); setPage(1); }}>
                    <option value="">Все статусы</option>
                    {Object.values(TransactionStatus).map((value) => <option key={value} value={value}>{statusNames[value]}</option>)}
                </AdminSelect>
            </div>

            {error && <p role="alert" className="rounded-xl border border-red-800 bg-red-900/30 p-4 text-red-300">{error}</p>}

            <AdminTable>
                    <thead className="bg-gray-950/70 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        <tr className="border-b border-gray-800"><th className="px-6 py-4">ID</th><th className="px-6 py-4">Пользователь</th><th className="px-6 py-4">Товар</th><th className="px-6 py-4">Сумма</th><th className="px-6 py-4">Статус</th><th className="px-6 py-4">Дата</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {loading ? (
                            <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-400">Загрузка транзакций...</td></tr>
                        ) : visibleTransactions.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">Транзакции не найдены</td></tr>
                        ) : visibleTransactions.map((transaction) => (
                            <tr key={transaction.id} className="border-b border-gray-800/70 transition-colors last:border-0 hover:bg-white/[0.025]">
                                <td className="px-6 py-4 font-mono text-xs text-gray-500">#{transaction.id}</td>
                                <td className="px-6 py-4 font-medium text-white">{transaction.user.displayName || transaction.user.username}</td>
                                <td className="px-6 py-4">{transaction.productName}<div className="mt-1 text-xs text-gray-500">Товар #{transaction.productId}</div></td>
                                <td className="px-6 py-4 font-semibold tabular-nums text-emerald-300">{transaction.amount} ₽</td>
                                <td className="px-6 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs ${transaction.status === TransactionStatus.SUCCESS ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : transaction.status === TransactionStatus.PENDING ? 'border-amber-500/20 bg-amber-500/10 text-amber-200' : transaction.status === TransactionStatus.REFUNDED ? 'border-gray-700 bg-gray-800 text-gray-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>{statusNames[transaction.status] ?? transaction.status}</span></td>
                                <td className="whitespace-nowrap px-6 py-4 text-xs text-gray-500">{new Date(transaction.createdAt).toLocaleString('ru-RU')}</td>
                            </tr>
                        ))}
                    </tbody>
            </AdminTable>

            <div className="flex items-center justify-between rounded-xl border border-gray-800 bg-gray-900 p-4">
                <button disabled={page <= 1 || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current - 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Назад</button>
                <span className="text-sm text-gray-400">Страница {page} из {pageCount}</span>
                <button disabled={page >= pageCount || loading} onClick={() => { setLoading(true); setError(null); setPage((current) => current + 1); }} className="rounded-lg bg-gray-800 px-4 py-2 text-white disabled:opacity-40">Вперёд</button>
            </div>
        </div>
    );
}
