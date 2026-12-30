import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

export default function MainLayout() {

    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-slate-50">
            <Sidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="min-h-screen lg:ml-64">
                <Header
                    onMenuClick={() => setSidebarOpen(true)}
                />

                <main className="
                    mx-auto max-w-[1800px]
                    p-4 md:p-8
                ">
                    <Outlet />
                </main>

                <footer className="
                    px-8 py-5 text-center
                    text-xs text-slate-400
                ">
                    BiblioUni — Bibliothèque Universitaire
                    · MongoDB & Neo4j
                </footer>
            </div>
        </div>
    );
}