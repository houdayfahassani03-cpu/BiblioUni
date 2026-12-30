
import { useEffect, useState, useCallback } from "react";
import {
    Database, Network, RefreshCw,
    CheckCircle, Clock, AlertTriangle,
    Activity, Server
} from "lucide-react";

import { request } from "../api/request";

import {
    formatNumber,
    formatDateTime
} from "../utils/formatters";

import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Loader from "../components/ui/Loader";
import StatCard from "../components/ui/StatCard";

export default function Synchronisation() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        setRefreshing(true);

        try {
            const result = await request("/sync/status");

            setData(result);
            setError("");

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load();

        const timer = setInterval(load, 10000);

        return () => clearInterval(timer);
    }, [load]);

    if (loading) return <Loader />;

    if (!data) {
        return (
            <div className="panel space-y-4">
                <p className="text-red-600">{error}</p>

                <Button onClick={load}>
                    Réessayer
                </Button>
            </div>
        );
    }

    const sync = data.synchronization;
    const worker = data.worker;

    const databases = [
        {
            name: "MongoDB",
            description: "Base principale distribuée",
            icon: Database,
            connected: data.databases.mongodb.connected,
            port: 27020
        },
        {
            name: "Neo4j",
            description: "Base de données orientée graphe",
            icon: Network,
            connected: data.databases.neo4j.connected,
            port: 7687
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="page-title">
                        Synchronisation des bases
                    </h1>

                    <p className="page-subtitle">
                        Surveillance de MongoDB, Neo4j et du worker.
                    </p>
                </div>

                <Button
                    icon={RefreshCw}
                    variant="outline"
                    loading={refreshing}
                    onClick={load}
                >
                    Actualiser
                </Button>
            </div>

            {error && (
                <div className="rounded-xl bg-red-50 p-4 text-red-700">
                    Actualisation impossible : {error}.
                    Les données affichées sont anciennes.
                </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
                {databases.map(db => (
                    <div key={db.name} className="panel space-y-5">
                        <div className="flex items-center gap-4">
                            <div className="rounded-xl bg-blue-50 p-4 text-blue-600">
                                <db.icon size={28} />
                            </div>

                            <div className="flex-1">
                                <h2 className="text-xl font-bold">
                                    {db.name}
                                </h2>

                                <p className="text-sm text-slate-500">
                                    {db.description}
                                </p>
                            </div>

                            <Badge variant={
                                db.connected ? "success" : "danger"
                            }>
                                {db.connected ? "Connecté" : "Déconnecté"}
                            </Badge>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4 text-sm">
                            Port local : {db.port}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Total événements"
                    value={sync.total}
                    icon={Activity}
                />

                <StatCard
                    title="Synchronisés"
                    value={sync.synced}
                    icon={CheckCircle}
                    color="green"
                />

                <StatCard
                    title="En attente"
                    value={sync.pending}
                    icon={Clock}
                    color="orange"
                />

                <StatCard
                    title="Erreurs"
                    value={sync.error}
                    icon={AlertTriangle}
                    color="red"
                />
            </div>

            <div className="panel space-y-5">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">
                        Progression globale
                    </h2>

                    <Badge variant={
                        data.status === "healthy" ? "success" :
                        data.status === "degraded" ? "danger" :
                        "warning"
                    }>
                        {data.status === "healthy" ? "Synchronisé" :
                         data.status === "degraded" ? "Mode dégradé" :
                         "Synchronisation en cours"}
                    </Badge>
                </div>

                <p className="text-4xl font-bold">
                    {sync.percentage} %
                </p>

                <div className="h-5 overflow-hidden rounded-full bg-slate-100">
                    <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-500"
                        style={{
                            width: `${Math.min(100, Math.max(0, sync.percentage))}%`
                        }}
                    />
                </div>

                <p className="text-sm text-slate-500">
                    {formatNumber(sync.synced)} événements synchronisés
                    sur {formatNumber(sync.total)}
                </p>

                <p className="text-sm text-slate-500">
                    Dernière synchronisation :
                    {" "}
                    {formatDateTime(sync.lastSynchronization)}
                </p>
            </div>

            <div className="panel space-y-5">
                <div className="flex items-center gap-3">
                    <Server className="text-blue-600" size={25} />

                    <h2 className="text-lg font-bold">
                        Worker de synchronisation
                    </h2>

                    <Badge variant={worker.started ? "success" : "danger"}>
                        {worker.started ? "Actif" : "Arrêté"}
                    </Badge>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        ["État", worker.running ? "Traitement en cours" : "En attente"],
                        ["Intervalle", `${worker.interval / 1000} secondes`],
                        ["Taille du lot", worker.batchSize],
                        ["Événements traités", worker.totalProcessed],
                        ["Réussites", worker.totalSucceeded],
                        ["Échecs", worker.totalFailed],
                        ["Dernière exécution", formatDateTime(worker.lastExecution)],
                        ["Dernière réussite", formatDateTime(worker.lastSuccess)],
                        ["Erreur détectée", worker.hasError ? "Oui" : "Non"]
                    ].map(([label, value]) => (
                        <div
                            key={label}
                            className="rounded-xl bg-slate-50 p-4"
                        >
                            <p className="text-xs text-slate-500">
                                {label}
                            </p>

                            <p className="mt-2 font-semibold">
                                {value}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            <div className={`rounded-xl border p-5 ${
                data.recommendations.stale
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}>
                <h3 className="font-bold">
                    État des recommandations
                </h3>

                <p className="mt-2 text-sm">
                    {data.recommendations.message}
                </p>
            </div>

            <p className="text-right text-xs text-slate-400">
                Actualisation automatique toutes les 10 secondes.
            </p>
        </div>
    );
}
