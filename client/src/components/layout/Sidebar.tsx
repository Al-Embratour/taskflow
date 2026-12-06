
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useCurrentUser } from "@/hooks/useCurrentUser";

export default function Sidebar() {
    const pathname = usePathname();
    const [isOpen, setIsOpen] = useState(false);
    const { user, signOut } = useCurrentUser();

    return (
        <>
            {/* Mobile menu button */}
            <button
                type="button"
                onClick={() => setIsOpen((open) => !open)}
                className="fixed left-4 top-4 z-50 rounded-lg border border-line bg-white p-2 text-slate-700 shadow-sm md:hidden"
                aria-expanded={isOpen}
                aria-label="Toggle sidebar"
            >
                {isOpen ? "✕" : "☰"}
            </button>

            {isOpen && (
                <div
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 z-30 bg-black/30 md:hidden"
                    aria-hidden="true"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed left-0 top-0 z-40 flex h-screen w-[220px] flex-col
                border-r border-line bg-white p-5 shadow-lg
                transition-transform duration-300
                ${isOpen ? "translate-x-0" : "-translate-x-full"}
                md:translate-x-0 md:shadow-none`}
            >
                {/* Logo */}
                <Link
                    href="/"
                    onClick={() => setIsOpen(false)}
                    className="mb-8 mt-12 text-2xl font-bold tracking-tight md:mt-0"                >
                    Taskflow
                </Link>

                {/* Navigation */}
                <nav className="flex flex-col gap-2">
                    <Link
                        href="/"
                        onClick={() => setIsOpen(false)}
                        className={`rounded-lg px-3 py-2 text-sm font-medium ${pathname === "/"
                            ? "bg-slate-100 text-slate-900"
                            : "text-slate-600 hover:bg-slate-50"
                            }`}
                    >
                        Tasks
                    </Link>

                    <Link
                        href="/settings"
                        onClick={() => setIsOpen(false)}
                        className={`rounded-lg px-3 py-2 text-sm font-medium ${pathname === "/settings"
                            ? "bg-slate-100 text-slate-900"
                            : "text-slate-600 hover:bg-slate-50"
                            }`}
                    >
                        Settings
                    </Link>
                </nav>

                {/* User and Sign out */}
                <div className="mt-auto shrink-0 border-t border-line pt-4">
                    <p className="mb-3 truncate px-3 text-sm font-medium text-slate">
                        {user?.username.toUpperCase()}
                    </p>

                    <button
                        type="button"
                        onClick={() => void signOut()}
                        className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-50"
                    >
                        Sign out
                    </button>
                </div>
            </aside>
        </>
    );
}
