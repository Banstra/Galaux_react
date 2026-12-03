import { Suspense } from 'react';

interface MockTransaction {
    id: string;
    user: string;
    product: string;
    amount: number;
    status: 'SUCCESS' | 'PENDING' | 'FAILED';
    date: string;
}

// Заглушка
const MOCK_TRANSACTIONS: MockTransaction[] = [
    { id: 'TXN-1042', user: 'Steve', product: 'VIP статус', amount: 299, status: 'SUCCESS', date: '2026-12-03 14:20' },
    { id: 'TXN-1041', user: 'Alex', product: 'Набор ресурсов', amount: 99, status: 'PENDING', date: '2026-12-03 14:15' },
    { id: 'TXN-1040', user: 'Notch', product: 'Разбан', amount: 500, status: 'SUCCESS', date: '2026-12-03 13:00' },
    { id: 'TXN-1039', user: 'Herobrine', product: 'Скин "Рыцарь"', amount: 149, status: 'FAILED', date: '2026-12-03 12:45' },
];

function TransactionsList() {
    return (
        <div className="space-y-4">
            <div className="flex gap-4 mb-6">
                <input
                    type="text"
                    placeholder="Поиск по ID или нику..."
                    className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 w-64"
                />
                <select className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                    <option value="">Все статусы</option>
                    <option value="SUCCESS">Успешные</option>
                    <option value="PENDING">В ожидании</option>
                    <option value="FAILED">Ошибка</option>
                </select>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm text-gray-300">
                    <thead className="bg-gray-800 text-xs uppercase text-gray-400">
                    <tr>
                        <th className="px-6 py-3">ID Транзакции</th>
                        <th className="px-6 py-3">Пользователь</th>
                        <th className="px-6 py-3">Товар</th>
                        <th className="px-6 py-3">Сумма</th>
                        <th className="px-6 py-3">Статус</th>
                        <th className="px-6 py-3">Дата</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                    {MOCK_TRANSACTIONS.map((txn) => (
                        <tr key={txn.id} className="hover:bg-gray-800/50 transition-colors">
                            <td className="px-6 py-4 font-mono text-gray-400">{txn.id}</td>
                            <td className="px-6 py-4 font-medium text-white">{txn.user}</td>
                            <td className="px-6 py-4">{txn.product}</td>
                            <td className="px-6 py-4 font-bold text-green-400">{txn.amount} ₽</td>
                            <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      txn.status === 'SUCCESS' ? 'bg-green-900/30 text-green-400' :
                          txn.status === 'PENDING' ? 'bg-yellow-900/30 text-yellow-400' :
                              'bg-red-900/30 text-red-400'
                  }`}>
                    {txn.status === 'SUCCESS' ? 'Успешно' :
                        txn.status === 'PENDING' ? 'В обработке' : 'Ошибка'}
                  </span>
                            </td>
                            <td className="px-6 py-4 text-gray-500">{txn.date}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function TransactionsPage() {
    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <header className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-white">Транзакции</h2>
                    <p className="text-gray-400 mt-2">История платежей и покупок в магазине.</p>
                </div>
                <button className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors border border-gray-700">
                    Экспорт в CSV
                </button>
            </header>

            <Suspense fallback={<div className="text-gray-400">Загрузка транзакций...</div>}>
                <TransactionsList />
            </Suspense>
        </div>
    );
}