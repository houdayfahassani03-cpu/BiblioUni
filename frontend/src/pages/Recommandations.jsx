
import { useEffect, useState } from "react";
import {
    Sparkles, Network, Users, Heart,
    BookOpen, RefreshCw, AlertTriangle
} from "lucide-react";

import { request } from "../api/request";
import { useLecteur } from "../context/LecteurContext";
import { formatDateTime } from "../utils/formatters";

import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Loader from "../components/ui/Loader";
import EmptyState from "../components/ui/EmptyState";

const algorithms = [
    {
        key: "lecturesCommunes",
        title: "Lectures communes",
        description: "Livres lus par des lecteurs partageant vos lectures.",
        icon: Network,
        color: "bg-blue-50 text-blue-600"
    },
    {
        key: "lecteursSimilaires",
        title: "Lecteurs similaires",
        description: "Lecteurs ayant au moins deux lectures en commun.",
        icon: Users,
        color: "bg-violet-50 text-violet-600"
    },
    {
        key: "themesFavoris",
        title: "Thèmes favoris",
        description: "Suggestions basées sur vos appréciations.",
        icon: Heart,
        color: "bg-rose-50 text-rose-600"
    }
];

export default function Recommandations() {
    const { lecteurId, lecteurActif } = useLecteur();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [limit, setLimit] = useState(10);

    useEffect(() => {
        let active = true;

        setData(null);
        setError("");

        if (!lecteurId) {
            setLoading(false);
            return;
        }

        setLoading(true);

        request(`/recommandations/${lecteurId}?limit=${limit}`)
            .then(result => {
                if (active) setData(result);
            })
            .catch(err => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };

    }, [lecteurId, refresh, limit]);

    if (!lecteurId) {
        return <EmptyState
            title="Sélectionnez un lecteur"
            message="Les recommandations sont personnalisées."
        />;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="page-title">
                        Recommandations intelligentes
                    </h1>

                    <p className="page-subtitle">
                        Suggestions personnalisées pour {lecteurActif?.nom}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <select
                        className="input-field"
                        value={limit}
                        onChange={e => setLimit(Number(e.target.value))}
                    >
                        <option value={5}>5 résultats</option>
                        <option value={10}>10 résultats</option>
                        <option value={20}>20 résultats</option>
                        <option value={50}>50 résultats</option>
                    </select>

                    <Button
                        icon={RefreshCw}
                        variant="outline"
                        loading={loading}
                        onClick={() => setRefresh(r => r + 1)}
                    >
                        Actualiser
                    </Button>
                </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-violet-700 p-7 text-white">
                <Sparkles size={34} />

                <h2 className="mt-4 text-2xl font-bold">
                    Découvrez votre prochaine lecture
                </h2>

                <p className="mt-2 text-sm text-blue-100">
                    Notre moteur Neo4j analyse les relations entre
                    lecteurs, livres et thèmes pour vous proposer
                    des ouvrages disponibles.
                </p>
            </div>

            {loading ? <Loader /> : error ? (
                <div className="panel text-red-600">{error}</div>
            ) : data && (
                <>
                    {data.stale && (
                        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                            <AlertTriangle size={22} />

                            <div>
                                <p className="font-semibold">
                                    Recommandations potentiellement obsolètes
                                </p>
                                <p className="mt-1 text-sm">
                                    {data.message}
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="panel flex flex-wrap items-center justify-between gap-3">
                        <Badge variant={
                            !data.available ? "danger" :
                            data.stale ? "warning" : "success"
                        }>
                            {!data.available ? "Service partiellement ou totalement indisponible" :
                             data.stale ? "Synchronisation en cours" :
                             "Recommandations à jour"}
                        </Badge>

                        <p className="text-xs text-slate-500">
                            Dernière synchronisation :
                            {" "}
                            {formatDateTime(data.lastSynchronization)}
                        </p>
                    </div>

                    {algorithms.map(algorithm => {
                        const group =
                            data.recommandations?.[algorithm.key];

                        const books = group?.data || [];

                        return (
                            <section
                                key={algorithm.key}
                                className="panel space-y-5"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`rounded-xl p-4 ${algorithm.color}`}>
                                        <algorithm.icon size={25} />
                                    </div>

                                    <div className="flex-1">
                                        <h2 className="text-lg font-bold">
                                            {algorithm.title}
                                        </h2>

                                        <p className="text-sm text-slate-500">
                                            {algorithm.description}
                                        </p>
                                    </div>

                                    <Badge variant="info">
                                        {books.length} résultat(s)
                                    </Badge>
                                </div>

                                {!group?.available ? (
                                    <EmptyState
                                        title="Algorithme indisponible"
                                        message="Vérifiez la connexion Neo4j."
                                    />
                                ) : books.length === 0 ? (
                                    <EmptyState
                                        title="Aucune recommandation"
                                        message="Les résultats dépendent des lectures et appréciations du lecteur."
                                    />
                                ) : (
                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                        {books.map(book => (
                                            <div
                                                key={book.livreId}
                                                className="space-y-4 rounded-xl border border-slate-200 p-4"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <BookOpen
                                                        size={28}
                                                        className="text-blue-600"
                                                    />

                                                    <Badge variant="info">
                                                        Score : {book.score}
                                                    </Badge>
                                                </div>

                                                <div>
                                                    <h3 className="font-bold">
                                                        {book.titre}
                                                    </h3>

                                                    <p className="text-sm text-slate-500">
                                                        {book.auteur}
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    {(book.themes || []).map(theme => (
                                                        <Badge
                                                            key={theme._id || theme}
                                                            variant="neutral"
                                                        >
                                                            {theme.nom || theme}
                                                        </Badge>
                                                    ))}
                                                </div>

                                                <Badge variant="success">
                                                    Disponible
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </>
            )}
        </div>
    );
}
