"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";

type AppShellProps = {
    children: React.ReactNode;
};

export default function AppShell({ children }: AppShellProps) {

    const pathname = usePathname();
    const isAuthPage = pathname === "/login" || pathname === "/register";

    return (
        <div className="min-h-screen">
            {!isAuthPage && <Sidebar />}

            <main
                className={
                    isAuthPage
                        ? "min-h-screen"
                        : "min-h-screen pt-16 md:ml-[220px] md:pt-0"
                }
            >
                {children}

            </main>
        </div>
    );
}