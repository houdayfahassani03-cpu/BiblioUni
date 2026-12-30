
import { useEffect, useState } from "react";
import { Heart, BookOpen, Search } from "lucide-react";
import toast from "react-hot-toast";

import { request } from "../api/request";
import { useLecteur } from "../context/LecteurContext";

import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Loader from "../components/ui/Loader";
import EmptyState from "../components/ui/EmptyState";
import Pagination from "../components/ui/Pagination";

export default function Appreciations() {
    const { lecteurId, lecteurActif } = useLecteur();

    const [livres, setLivres] = useState([]);
    const [likes, setLikes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [onlyLiked, setOnlyLiked] = useState(false);
    const [page, setPage] = useState(1);

    const pageSize = 12;

    useEffect(() => {
        let active = true;

        setPage(1);
        setLikes([]);
        setError("");

        if (!lecteurId) {
            setLoading(false);
            return;
        }

        setLoading(true);

        Promise.all([
            request("/livres"),
            request(`/appreciations/lecteur/${lecteurId}`)
        ]).then(([books, appreciations]) => {
            if (!active) return;

            setLivres(books || []);
            setLikes(appreciations || []);

        }).catch(err => {
            if (active) setError(err.message);

        }).finally(() => {
            if (active) setLoading(false);
        });

        return () => {
            active = false;
        };

    }, [lecteurId]);

    const getLike = livreId => likes.find(
        like => (like.livreId?._id || like.livreId) === livreId
    );

    async function toggleLike(livre) {
        setSaving(true);

        try {
            const like = getLike(livre._id);

            if (like) {
                await request(
                    `/appreciations/${like._id}`,
                    "DELETE"
                );

                setLikes(previous =>
                    previous.filter(l => l._id !== like._id)
                );

                toast.success("Appréciation retirée");

            } else {
                const created = await request(
                    "/appreciations",
                    "POST",
                    {
                        lecteurId,
                        livreId: livre._id
                    }
                );

                setLikes(previous => [...previous, created]);

                toast.success("Livre ajouté aux favoris");
            }

        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (!lecteurId) {
        return <EmptyState
            title="Aucun lecteur sélectionné"
            message="Sélectionnez un lecteur dans le menu supérieur."
        />;
    }

    if (loading) return <Loader />;

    if (error) {
        return <div className="panel text-red-600">{error}</div>;
    }

    const filtered = livres.filter(livre =>
        `${livre.titre} ${livre.auteur}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
        (!onlyLiked || Boolean(getLike(livre._id)))
    );

    const currentPage = Math.min(
        page,
        Math.max(1, Math.ceil(filtered.length / pageSize))
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="page-title">Mes appréciations</h1>
                <p className="page-subtitle">
                    Les préférences de {lecteurActif?.nom}
                </p>
            </div>

            <div className="panel flex items-center gap-4">
                <div className="rounded-2xl bg-rose-50 p-4 text-rose-500">
                    <Heart size={30} />
                </div>

                <div>
                    <p className="text-sm text-slate-500">
                        Livres favoris
                    </p>
                    <p className="text-3xl font-bold">{likes.length}</p>
                </div>
            </div>

            <div className="panel flex flex-wrap items-center gap-4">
                <div className="relative max-w-md flex-1">
                    <Search
                        size={19}
                        className="absolute left-3 top-3.5 text-slate-400"
                    />

                    <input
                        className="input-field pl-10"
                        placeholder="Rechercher un livre..."
                        value={search}
                        onChange={e => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                    />
                </div>

                <Button
                    variant={!onlyLiked ? "primary" : "outline"}
                    onClick={() => {
                        setOnlyLiked(false);
                        setPage(1);
                    }}
                >
                    Tous les livres
                </Button>

                <Button
                    icon={Heart}
                    variant={onlyLiked ? "primary" : "outline"}
                    onClick={() => {
                        setOnlyLiked(true);
                        setPage(1);
                    }}
                >
                    Mes favoris
                </Button>
            </div>

            {filtered.length === 0 ? (
                <EmptyState title="Aucun livre trouvé" />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filtered.slice(
                        (currentPage - 1) * pageSize,
                        currentPage * pageSize
                    ).map(livre => {
                        const liked = Boolean(getLike(livre._id));

                        return (
                            <div
                                key={livre._id}
                                className="panel flex flex-col gap-4"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="rounded-xl bg-blue-50 p-4 text-blue-600">
                                        <BookOpen size={28} />
                                    </div>

                                    <button
                                        disabled={saving}
                                        aria-label={liked
                                            ? "Retirer des favoris"
                                            : "Ajouter aux favoris"}
                                        onClick={() => toggleLike(livre)}
                                        className={`rounded-full p-3 ${
                                            liked
                                                ? "bg-rose-50 text-rose-500"
                                                : "bg-slate-100 text-slate-400"
                                        }`}
                                    >
                                        <Heart
                                            size={23}
                                            fill={liked ? "currentColor" : "none"}
                                        />
                                    </button>
                                </div>

                                <div className="flex-1">
                                    <h2 className="font-bold">
                                        {livre.titre}
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-500">
                                        {livre.auteur}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {(livre.themeIds || []).map(theme => (
                                        <Badge
                                            key={theme._id || theme}
                                            variant="info"
                                        >
                                            {theme.nom || theme}
                                        </Badge>
                                    ))}
                                </div>

                                <Badge variant={
                                    livre.disponible ? "success" : "warning"
                                }>
                                    {livre.disponible
                                        ? "Disponible"
                                        : "Emprunté"}
                                </Badge>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="panel p-0">
                <Pagination
                    page={currentPage}
                    total={filtered.length}
                    pageSize={pageSize}
                    onChange={setPage}
                />
            </div>
        </div>
    );
}
