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
                className="text-slate-700 fixed left-4 top-4 z-50 rounded-lg border border-line bg-white p-2 shadow-sm md:hidden" aria-expanded={isOpen}
                aria-label="Toggle sidebar"
            >
                {isOpen ? "✕" : "☰"}
            </button>

            {/* Sidebar */}
            <aside
                className={`
                    
            
                    fixed left-0 top-0 z-40 h-screen w-[220px]
                    border-r border-line bg-white p-5 shadow-lg
                    transition-transform duration-300
                    ${isOpen ? "translate-x-0" : "-translate-x-full"}
                    md:translate-x-0 md:shadow-none
        `}

            >

                <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="mb-6 self-end rounded-lg border border-line p-2 text-slate-700 md:hidden"
                    aria-label="Close sidebar"
                >
                    ✕
                </button>

                <div className="flex h-full flex-col">
                    <Link
                        href="/"
                        onClick={() => setIsOpen(false)}
                        className="mb-8 text-2xl font-bold tracking-tight"
                    >
                        Taskflow
                    </Link>

                    <nav className="flex flex-col gap-2">
                        <Link
                            href="/"
                            onClick={() => setIsOpen(false)}
                            className={`rounded-lg px-3 py-2 text-sm font-medium ${pathname === "/" ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            Tasks
                        </Link>

                        <Link
                            href="/settings"
                            onClick={() => setIsOpen(false)}
                            className={`rounded-lg px-3 py-2 text-sm font-medium ${pathname === "/settings" ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-50"
                                }`}
                        >
                            Settings
                        </Link>
                    </nav>

                    <div className="mt-auto border-t border-line pt-4">
                        <p className="mb-3 truncate px-3 text-sm font-medium text-slate">
                            {user?.username.toUpperCase()}
                        </p>

                        <button
                            type="button"
                            onClick={() => void signOut()}
                            className="text-slate-600 hover:bg-slate-50 w-full rounded-lg px-3 py-2 text-left text-sm font-medium"
                        >
                            Sign out
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );

}
