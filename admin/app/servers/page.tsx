'use client';

import { ServerDto } from '@galaux/core-types';

const MOCK_SERVERS: ServerDto[] = [
    {
        id: 1,
        name: 'Galaux Vanilla',
        ip: 'play.galaux.com',
        status: 'online',
        description: 'Классическое выживание',
        isWhitelist: false,
        onlinePlayers: 42,
        maxPlayers: 100,
        modpack: null,
        owners: [],
    },
    {
        id: 2,
        name: 'SkyFactory 4',
        ip: 'sky.galaux.com',
        status: 'online',
        description: 'Небесная фабрика',
        isWhitelist: true,
        onlinePlayers: 15,
        maxPlayers: 20,
        modpack: {
            id: 1,
            name: 'SkyFactory 4',
            description: 'Лучшая сборка',
            iconUrl: null,
            mcVersion: '1.12.2',
            version: '4.2.4',
            mods: [],
        },
        owners: [],
    },
    {
        id: 3,
        name: 'Create: Above and Beyond',
        ip: 'create.galaux.com',
        status: 'offline',
        description: 'Техномагия',
        isWhitelist: false,
        onlinePlayers: 0,
        maxPlayers: 50,
        modpack: {
            id: 2,
            name: 'Create: A&B',
            description: 'Механизмы',
            iconUrl: null,
            mcVersion: '1.16.5',
            version: '1.2',
            mods: [],
        },
        owners: [],
    },
];

function ServersList() {
    // const response = await fetchWithAuth('/servers');
    // const servers: ServerDto[] = Array.isArray(response) ? response : response.data || [];

    const servers = MOCK_SERVERS;

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-gray-800 text-xs uppercase text-gray-400">
                    <tr>
                        <th className="px-6 py-3">ID</th>
                        <th className="px-6 py-3">Название</th>
                        <th className="px-6 py-3">IP-адрес</th>
                        <th className="px-6 py-3">Статус</th>
                        <th className="px-6 py-3">Онлайн</th>
                        <th className="px-6 py-3">Модпак</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                    {servers.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                                Серверы не найдены
                            </td>
                        </tr>
                    ) : (
                        servers.map((server) => (
                            <tr key={server.id} className="hover:bg-gray-800/50 transition-colors">
                                <td className="px-6 py-4 font-mono text-gray-500">{server.id}</td>
                                <td className="px-6 py-4 font-medium text-white">{server.name}</td>
                                <td className="px-6 py-4 font-mono text-gray-400">{server.ip}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${server.status === 'online'
                                            ? 'bg-green-900/30 text-green-400'
                                            : 'bg-red-900/30 text-red-400'
                                        }`}>
                                        {server.status === 'online' ? 'В сети' : 'Оффлайн'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-white font-medium">{server.onlinePlayers}</span>
                                        <span className="text-gray-500">/ {server.maxPlayers ?? '—'}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    {server.modpack ? (
                                        <span className="text-purple-400">{server.modpack.name}</span>
                                    ) : (
                                        <span className="text-gray-500">Ванильный</span>
                                    )}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default function ServersPage() {
    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <header className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-white">Серверы</h2>
                    <p className="text-gray-400 mt-2">Управление игровыми серверами и сборками.</p>
                </div>
                <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
                    + Добавить сервер
                </button>
            </header>

            <ServersList />
        </div>
    );
}