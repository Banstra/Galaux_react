import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import React from "react";
import { SidebarLayout } from "@/components/SidebarLayout";

const inter = Inter({ subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
    title: "Galaux Admin",
    description: "Панель управления лаунчером",
};

export default function RootLayout({
                                       children,
                                   }: {
    children: React.ReactNode;
}) {
    return (
        <html lang="ru">
        <body className={`${inter.className} bg-gray-950 text-gray-100 h-screen overflow-hidden`}>
        <SidebarLayout>{children}</SidebarLayout>
        </body>
        </html>
    );
}