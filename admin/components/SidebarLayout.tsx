'use client';

import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { Navigation } from './Navigation';
import { logout } from '@/lib/auth';
import React, { Suspense } from "react";

export function SidebarLayout({ children }: { children: React.ReactNode }) {
    return (
        <Suspense fallback={<div className="min-h-screen bg-gray-950" />}>
            <SidebarLayoutContent>{children}</SidebarLayoutContent>
        </Suspense>
    );
}

function SidebarLayoutContent({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();

    if (pathname === '/login') {
        return <div className="min-h-screen bg-gray-950">{children}</div>;
    }

    return (
        <div className="flex h-screen">
            <aside className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col">
                <div className="p-6 border-b border-gray-800">
                    <h1 className="text-2xl font-bold text-white tracking-wider">Galaux</h1>
                    <p className="text-xs text-gray-400 mt-1">Admin Panel</p>
                </div>
                <Navigation />
                <div className="flex items-center justify-between border-t border-gray-800 p-4 text-sm">
                    <span className="text-gray-500">v1.0.0</span>
                    <button
                        onClick={() => {
                            logout();
                            router.push('/login');
                        }}
                        className="text-gray-400 hover:text-white"
                    >
                        Выйти
                    </button>
                </div>
            </aside>
            <main className="flex-1 overflow-y-auto p-8">
                {children}
            </main>
        </div>
    );
}