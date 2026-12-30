
import { useState, useEffect, useCallback } from "react";

import {
    Users,
    BookOpen,
    BookMarked,
    Clock,
    Heart,
    AlertTriangle,
    RefreshCw,
    Database,
    CheckCircle2
} from "lucide-react";

import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar
} from "recharts";

import { dashboardApi } from "../api/dashboardApi";
import { syncApi } from "../api/syncApi";

import StatCard from "../components/ui/StatCard";
import Button from "../components/ui/Button";
import Loader from "../components/ui/Loader";
import Badge from "../components/ui/Badge";
import DataTable from "../components/ui/DataTable";

import {
    formatNumber,
    formatMonth,
    formatDate,
    formatDateTime
} from "../utils/formatters";

const STATUS_COLORS = {
    en_cours: "#f59e0b",
    retourne: "#10b981",
    annule: "#ef4444"
};

const STATUS_LABELS = {
    en_cours: "En cours",
    retourne: "Retournés",
    annule: "Annulés"
};

export default function Dashboard() {

    const [data, setData] = useState(null);
    const [sync, setSync] = useState(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState(null);

    const loadDashboard = useCallback(async () => {

        setRefreshing(true);
        setError(null);

        try {

            const response = await dashboardApi.getAll();

            setData(response.data);

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    const loadSync = useCallback(async () => {
        try {
            const response = await syncApi.getStatus();

            setSync(response.data);

        } catch {
            setSync(null);
        }
    }, []);

    useEffect(() => {

        loadDashboard();
        loadSync();

        const interval = setInterval(loadSync, 10000);

        return () => clearInterval(interval);

    }, [loadDashboard, loadSync]);

    if (loading) return <Loader />;

    if (!data) {
        return (
            <div className="panel text-center">
                <AlertTriangle
                    className="mx-auto mb-4 text-red-500"
                    size={36}
                />

                <h2 className="font-bold">
                    Dashboard indisponible
                </h2>

                <p className="my-4 text-sm text-slate-500">
                    {error}
                </p>

                <Button onClick={loadDashboard}>
                    Réessayer
                </Button>
            </div>
        );
    }

    const stats = data.statistiques;

    const tauxDisponibilite = stats.totalLivres
        ? stats.livresDisponibles / stats.totalLivres * 100
        : 0;

    const totalHistorique =
        stats.totalEmprunts + stats.empruntsAnnules;

    const cards = [
        {
            title: "Total lecteurs",
            value: stats.totalLecteurs,
            icon: Users,
            color: "blue",
            description: "Lecteurs enregistrés"
        },
        {
            title: "Total livres",
            value: stats.totalLivres,
            icon: BookOpen,
            color: "purple",
            description: `${stats.livresDisponibles} disponibles`
        },
        {
            title: "Total emprunts",
            value: stats.totalEmprunts,
            icon: BookMarked,
            color: "green",
            description: "Hors emprunts annulés"
        },
        {
            title: "Emprunts en cours",
            value: stats.empruntsEnCours,
            icon: Clock,
            color: "orange",
            description: "Livres actuellement empruntés"
        },
        {
            title: "Emprunts en retard",
            value: stats.empruntsEnRetard,
            icon: AlertTriangle,
            color: "red",
            description: "Date de retour dépassée"
        },
        {
            title: "Appréciations",
            value: stats.totalAppreciations,
            icon: Heart,
            color: "cyan",
            description: "Livres aimés par les lecteurs"
        }
    ];

    const retardColumns = [
        {
            key: "lecteur",
            label: "Lecteur",
            render: row => row.lecteurId?.nom || "—"
        },
        {
            key: "livre",
            label: "Livre",
            render: row => row.livreId?.titre || "—"
        },
        {
            key: "dateRetourPrevue",
            label: "Retour prévu",
            render: row => formatDate(row.dateRetourPrevue)
        },
        {
            key: "joursRetard",
            label: "Retard",
            render: row => (
                <Badge variant="danger">
                    {row.joursRetard} jour(s)
                </Badge>
            )
        }
    ];

    return (
        <div className="space-y-7">

            {/* EN-TETE */}

            <div className="
                flex flex-wrap items-center
                justify-between gap-4
            ">
                <div>
                    <h1 className="page-title">
                        Tableau de bord
                    </h1>

                    <p className="page-subtitle">
                        Vue générale de votre bibliothèque universitaire
                    </p>
                </div>

                <Button
                    variant="outline"
                    icon={RefreshCw}
                    loading={refreshing}
                    onClick={() => {
                        loadDashboard();
                        loadSync();
                    }}
                >
                    Actualiser
                </Button>
            </div>

            {error && (
                <div className="
                    rounded-xl bg-red-50 p-4
                    text-sm text-red-700
                ">
                    {error}
                </div>
            )}

            {/* STATISTIQUES */}

            <div className="
                grid grid-cols-1 gap-4
                sm:grid-cols-2 xl:grid-cols-3
            ">
                {cards.map(card => (
                    <StatCard
                        key={card.title}
                        {...card}
                    />
                ))}
            </div>

            {/* GRAPHIQUES PRINCIPAUX */}

            <div className="
                grid grid-cols-1 gap-6 xl:grid-cols-3
            ">
                <div className="panel min-w-0 xl:col-span-2">
                    <h2 className="font-bold">
                        Évolution des emprunts
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Activité des 12 derniers mois
                    </p>

                    <div className="mt-6 h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.empruntsMensuels}>

                                <defs>
                                    <linearGradient
                                        id="empruntsGradient"
                                        x1="0" y1="0"
                                        x2="0" y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#3b82f6"
                                            stopOpacity={0.35}
                                        />

                                        <stop
                                            offset="100%"
                                            stopColor="#3b82f6"
                                            stopOpacity={0.01}
                                        />
                                    </linearGradient>
                                </defs>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e2e8f0"
                                />

                                <XAxis
                                    dataKey="mois"
                                    tickFormatter={formatMonth}
                                    tick={{ fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    tick={{ fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <Tooltip
                                    labelFormatter={formatMonth}
                                    formatter={value => [
                                        formatNumber(value),
                                        "Emprunts"
                                    ]}
                                />

                                <Area
                                    type="monotone"
                                    dataKey="total"
                                    stroke="#2563eb"
                                    strokeWidth={3}
                                    fill="url(#empruntsGradient)"
                                />

                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="panel min-w-0">
                    <h2 className="font-bold">
                        Répartition des emprunts
                    </h2>

                    <div className="relative mt-4 h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.repartitionEmprunts}
                                    dataKey="total"
                                    nameKey="statut"
                                    innerRadius="65%"
                                    outerRadius="90%"
                                    stroke="none"
                                >
                                    {data.repartitionEmprunts.map(item => (
                                        <Cell
                                            key={item.statut}
                                            fill={STATUS_COLORS[item.statut]}
                                        />
                                    ))}
                                </Pie>

                                <Tooltip
                                    formatter={(value, name) => [
                                        formatNumber(value),
                                        STATUS_LABELS[name]
                                    ]}
                                />
                            </PieChart>
                        </ResponsiveContainer>

                        <div className="
                            pointer-events-none absolute inset-0
                            flex flex-col items-center justify-center
                        ">
                            <span className="text-2xl font-bold">
                                {formatNumber(totalHistorique)}
                            </span>

                            <span className="text-xs text-slate-500">
                                Total
                            </span>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {data.repartitionEmprunts.map(item => (
                            <div
                                key={item.statut}
                                className="flex items-center gap-3"
                            >
                                <span
                                    className="h-3 w-3 rounded-full"
                                    style={{
                                        backgroundColor:
                                            STATUS_COLORS[item.statut]
                                    }}
                                />

                                <span className="text-sm text-slate-500">
                                    {STATUS_LABELS[item.statut]}
                                </span>

                                <span className="ml-auto font-semibold">
                                    {formatNumber(item.total)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* TOP LIVRES ET THEMES */}

            <div className="
                grid grid-cols-1 gap-6 xl:grid-cols-2
            ">
                <div className="panel">
                    <h2 className="font-bold">
                        Top 5 des livres
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Les livres les plus empruntés
                    </p>

                    <div className="mt-6 space-y-5">
                        {data.topLivres.map((livre, index) => (
                            <div
                                key={livre.livreId}
                                className="flex items-center gap-4"
                            >
                                <div className="
                                    flex h-10 w-10 shrink-0
                                    items-center justify-center
                                    rounded-xl bg-blue-50
                                    font-bold text-blue-600
                                ">
                                    {index + 1}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold">
                                        {livre.titre}
                                    </p>

                                    <p className="truncate text-xs text-slate-500">
                                        {livre.auteur}
                                    </p>
                                </div>

                                <Badge variant="info">
                                    {livre.totalEmprunts} emprunts
                                </Badge>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="panel min-w-0">
                    <h2 className="font-bold">
                        Livres par thème
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        {stats.totalThemes} thèmes disponibles
                    </p>

                    <div className="mt-5 h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={data.livresParTheme.slice(0, 8)}
                                layout="vertical"
                                margin={{ left: 10, right: 10 }}
                            >
                                <CartesianGrid
                                    horizontal={false}
                                    strokeDasharray="3 3"
                                />

                                <XAxis
                                    type="number"
                                    allowDecimals={false}
                                    tick={{ fontSize: 11 }}
                                />

                                <YAxis
                                    type="category"
                                    dataKey="nom"
                                    width={120}
                                    tick={{ fontSize: 10 }}
                                    tickFormatter={name =>
                                        name.replace("MASSIF-V1 ", "")
                                    }
                                />

                                <Tooltip />

                                <Bar
                                    dataKey="totalLivres"
                                    name="Livres"
                                    fill="#6366f1"
                                    radius={[0, 5, 5, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* DISPONIBILITE ET SYNCHRONISATION */}

            <div className="
                grid grid-cols-1 gap-6 xl:grid-cols-2
            ">
                <div className="panel">
                    <h2 className="font-bold">
                        Disponibilité du catalogue
                    </h2>

                    <div className="mt-5 flex items-end justify-between">
                        <span className="text-3xl font-bold">
                            {tauxDisponibilite.toFixed(1)} %
                        </span>

                        <span className="text-sm text-slate-500">
                            Livres disponibles
                        </span>
                    </div>

                    <div className="
                        mt-4 flex h-4 overflow-hidden
                        rounded-full bg-slate-100
                    ">
                        <div
                            className="bg-emerald-500"
                            style={{
                                width: `${tauxDisponibilite}%`
                            }}
                        />

                        <div
                            className="bg-amber-400"
                            style={{
                                width: stats.totalLivres
                                    ? `${100 - tauxDisponibilite}%`
                                    : "0%"
                            }}
                        />
                    </div>

                    <div className="
                        mt-4 flex justify-between
                        text-sm
                    ">
                        <span className="text-emerald-600">
                            {stats.livresDisponibles} disponibles
                        </span>

                        <span className="text-amber-600">
                            {stats.livresIndisponibles} empruntés
                        </span>
                    </div>
                </div>

                <div className="panel">
                    <div className="flex items-center gap-3">
                        <Database
                            size={22}
                            className="text-blue-600"
                        />

                        <h2 className="font-bold">
                            Synchronisation des bases
                        </h2>
                    </div>

                    {sync ? (
                        <>
                            <div className="
                                mt-5 flex items-center
                                justify-between
                            ">
                                <Badge variant={
                                    sync.status === "healthy"
                                        ? "success"
                                        : sync.status === "degraded"
                                            ? "danger"
                                            : "warning"
                                }>
                                    {sync.status === "healthy"
                                        ? "Synchronisé"
                                        : sync.status === "degraded"
                                            ? "Mode dégradé"
                                            : "Synchronisation en cours"
                                    }
                                </Badge>

                                <span className="text-2xl font-bold">
                                    {sync.synchronization.percentage} %
                                </span>
                            </div>

                            <div className="
                                mt-4 h-3 overflow-hidden
                                rounded-full bg-slate-100
                            ">
                                <div
                                    className="
                                        h-full rounded-full
                                        bg-blue-600 transition-all
                                    "
                                    style={{
                                        width: `${sync.synchronization.percentage}%`
                                    }}
                                />
                            </div>

                            <div className="
                                mt-4 grid grid-cols-3
                                gap-3 text-center
                            ">
                                {[
                                    ["Synchronisés", sync.synchronization.synced],
                                    ["En attente", sync.synchronization.pending],
                                    ["Erreurs", sync.synchronization.error]
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-xl bg-slate-50 p-3"
                                    >
                                        <p className="text-lg font-bold">
                                            {formatNumber(value)}
                                        </p>

                                        <p className="text-xs text-slate-500">
                                            {label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <p className="mt-6 text-sm text-slate-500">
                            État de synchronisation indisponible.
                        </p>
                    )}
                </div>
            </div>

            {/* TABLEAU DES RETARDS */}

            <div className="panel overflow-hidden p-0">
                <div className="flex items-center gap-3 p-5">
                    <AlertTriangle
                        size={21}
                        className="text-amber-500"
                    />

                    <h2 className="font-bold">
                        Emprunts en retard
                    </h2>

                    <Badge variant="danger">
                        {stats.empruntsEnRetard}
                    </Badge>
                </div>

                <DataTable
                    columns={retardColumns}
                    data={data.empruntsEnRetard.slice(0, 10)}
                />

                {data.empruntsEnRetard.length > 10 && (
                    <p className="
                        border-t border-slate-100
                        p-4 text-center text-xs
                        text-slate-500
                    ">
                        Affichage des 10 premiers retards
                    </p>
                )}
            </div>

            <div className="
                flex items-center justify-end
                gap-2 text-xs text-slate-400
            ">
                <CheckCircle2 size={15} />

                Dernière actualisation :
                {formatDateTime(data.dateActualisation)}
            </div>
        </div>
    );
}
