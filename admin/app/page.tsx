import Link from 'next/link';

const MOCK_STATS = [
    { title: 'Всего пользователей', value: '1 245', color: 'text-blue-400' },
    { title: 'Активные серверы', value: '12', color: 'text-green-400' },
    { title: 'Транзакции', value: '8 420', color: 'text-purple-400' },
    { title: 'Всего постов', value: '342', color: 'text-yellow-400' },
];

function StatsCards() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {MOCK_STATS.map((stat, idx) => (
                <div key={idx} className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-sm hover:border-gray-700 transition-colors">
                    <div className="flex justify-between items-start">
                        <h3 className="text-sm font-medium text-gray-400">{stat.title}</h3>
                    </div>
                    <div className="mt-4">
                        <span className={`text-3xl font-bold ${stat.color}`}>{stat.value}</span>
                    </div>
                </div>
            ))}
        </div>
    );
}

function RecentActivity() {
    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mt-8">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-white">Последние действия</h3>
                <Link href="/users" className="text-sm text-blue-400 hover:text-blue-300">
                    Смотреть всех
                </Link>
            </div>

            <div className="space-y-4">
                <div className="flex items-center gap-4 text-sm border-b border-gray-800 pb-4">
                    <div>
                        <p className="text-gray-200"><span className="font-medium text-white">testUser123</span> зарегистрировался в системе</p>
                        <p className="text-xs text-gray-500 mt-1">5 минут назад</p>
                    </div>
                </div>
                <div className="flex items-center gap-4 text-sm border-b border-gray-800 pb-4">
                    <div>
                        <p className="text-gray-200">Сервер <span className="font-medium text-white">Anarchy 1.20.1</span> успешно запущен</p>
                        <p className="text-xs text-gray-500 mt-1">20 минут назад</p>
                    </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                    <div>
                        <p className="text-gray-200">Новая покупка: <span className="font-medium text-white">VIP статус</span></p>
                        <p className="text-xs text-gray-500 mt-1">1 час назад</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function DashboardPage() {
    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <header>
                <h2 className="text-3xl font-bold text-white">Обзор системы</h2>
                <p className="text-gray-400 mt-2">Ключевые показатели платформы Galaux.</p>
            </header>
            <StatsCards />

            <RecentActivity />
        </div>
    );
}