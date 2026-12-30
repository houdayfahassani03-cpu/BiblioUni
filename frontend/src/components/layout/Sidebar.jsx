import { NavLink } from "react-router-dom";

import {
    LibraryBig,
    LayoutDashboard,
    Users,
    BookOpen,
    Tags,
    BookMarked,
    Heart,
    Sparkles,
    Database,
    X
} from "lucide-react";

const sections = [
    {
        title: "ESPACE GESTION",
        items: [
            { to: "/", label: "Dashboard", icon: LayoutDashboard },
            { to: "/lecteurs", label: "Lecteurs", icon: Users },
            { to: "/livres", label: "Catalogue", icon: BookOpen },
            { to: "/themes", label: "Thèmes", icon: Tags },
            { to: "/emprunts", label: "Emprunts", icon: BookMarked }
        ]
    },
    {
        title: "ESPACE LECTEUR",
        items: [
            { to: "/appreciations", label: "Appréciations", icon: Heart },
            { to: "/recommandations", label: "Recommandations", icon: Sparkles }
        ]
    },
    {
        title: "SYSTÈME",
        items: [
            { to: "/synchronisation", label: "Synchronisation", icon: Database }
        ]
    }
];

export default function Sidebar({
    open,
    onClose
}) {
    return (
        <>
            {open && (
                <div
                    onClick={onClose}
                    className="
                        fixed inset-0 z-30
                        bg-slate-950/50 lg:hidden
                    "
                />
            )}

            <aside className={`
                fixed inset-y-0 left-0 z-40
                flex w-64 flex-col bg-slate-950
                text-white transition-transform
                lg:translate-x-0
                ${open ? "translate-x-0" : "-translate-x-full"}
            `}>
                <div className="
                    flex h-20 items-center gap-3
                    border-b border-slate-800 px-5
                ">
                    <div className="rounded-xl bg-blue-600 p-2.5">
                        <LibraryBig size={25} />
                    </div>

                    <div>
                        <h1 className="text-xl font-bold">
                            BiblioUni
                        </h1>

                        <p className="text-xs text-slate-400">
                            University Library
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="ml-auto lg:hidden"
                        aria-label="Fermer le menu"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="
                    flex-1 space-y-7 overflow-y-auto p-4
                ">
                    {sections.map(section => (
                        <div key={section.title}>
                            <p className="
                                mb-3 px-3 text-[10px]
                                font-bold tracking-widest
                                text-slate-500
                            ">
                                {section.title}
                            </p>

                            <div className="space-y-1">
                                {section.items.map(item => (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        end={item.to === "/"}
                                        onClick={onClose}
                                        className={({ isActive }) => `
                                            flex items-center gap-3
                                            rounded-xl px-3 py-3
                                            text-sm font-medium transition
                                            ${isActive
                                                ? "bg-blue-600 text-white"
                                                : "text-slate-400 hover:bg-slate-800 hover:text-white"
                                            }
                                        `}
                                    >
                                        <item.icon size={19} />
                                        {item.label}
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="border-t border-slate-800 p-5">
                    <div className="flex items-center gap-2">
                        <span className="
                            h-2 w-2 rounded-full bg-emerald-400
                        " />

                        <span className="text-xs text-slate-400">
                            MongoDB + Neo4j
                        </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                        BiblioUni v1.0
                    </p>
                </div>
            </aside>
        </>
    );
}