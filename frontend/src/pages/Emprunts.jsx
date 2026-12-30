
import { useEffect, useState } from "react";
import {
    Plus, RefreshCw, CheckCircle,
    XCircle, Trash2, BookMarked,
    Clock, AlertTriangle
} from "lucide-react";
import toast from "react-hot-toast";

import { request } from "../api/request";
import { formatDate } from "../utils/formatters";

import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import Loader from "../components/ui/Loader";
import DataTable from "../components/ui/DataTable";
import Pagination from "../components/ui/Pagination";
import StatCard from "../components/ui/StatCard";

const initialForm = {
    lecteurId: "",
    livreId: "",
    dateRetourPrevue: ""
};

const enRetard = row =>
    row.statut === "en_cours" &&
    new Date(row.dateRetourPrevue) < new Date();

export default function Emprunts() {
    const [rows, setRows] = useState([]);
    const [lecteurs, setLecteurs] = useState([]);
    const [livres, setLivres] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statut, setStatut] = useState("tous");
    const [page, setPage] = useState(1);
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(initialForm);

    const pageSize = 15;

    async function load() {
        setLoading(true);
        setError("");

        try {
            const [e, l, b] = await Promise.all([
                request("/emprunts"),
                request("/lecteurs"),
                request("/livres")
            ]);

            setRows(e || []);
            setLecteurs(l || []);
            setLivres(b || []);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    async function create(event) {
        event.preventDefault();
        setSaving(true);

        try {
            await request("/emprunts", "POST", {
                lecteurId: form.lecteurId,
                livreId: form.livreId,
                dateRetourPrevue:
                    new Date(form.dateRetourPrevue).toISOString()
            });

            toast.success("Emprunt enregistré");
            setOpen(false);
            setForm(initialForm);
            await load();

        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    }

    async function action(row, type) {
        const messages = {
            retour: "Confirmer le retour du livre ?",
            annuler: "Confirmer l'annulation ?",
            supprimer: "Supprimer cet emprunt annulé ?"
        };

        if (!window.confirm(messages[type])) return;

        setSaving(true);

        try {
            const path = `/emprunts/${row._id}`;

            if (type === "supprimer") {
                await request(path, "DELETE");
            } else {
                await request(`${path}/${type}`, "PATCH");
            }

            toast.success("Opération réussie");
            await load();

        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    }

    const filtered = rows.filter(row => {
        const text = `
            ${row.lecteurId?.nom || ""}
            ${row.livreId?.titre || ""}
        `.toLowerCase();

        const matchStatut =
            statut === "tous" ||
            (statut === "retard"
                ? enRetard(row)
                : row.statut === statut);

        return matchStatut &&
            text.includes(search.toLowerCase());
    });

    const currentPage = Math.min(
        page,
        Math.max(1, Math.ceil(filtered.length / pageSize))
    );

    const columns = [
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
            key: "dateEmprunt",
            label: "Date emprunt",
            render: row => formatDate(row.dateEmprunt)
        },
        {
            key: "dateRetourPrevue",
            label: "Retour prévu",
            render: row => formatDate(row.dateRetourPrevue)
        },
        {
            key: "dateRetourEffective",
            label: "Retour effectif",
            render: row => formatDate(row.dateRetourEffective)
        },
        {
            key: "statut",
            label: "Statut",
            render: row => (
                <Badge variant={
                    enRetard(row) ? "danger" :
                    row.statut === "retourne" ? "success" :
                    row.statut === "annule" ? "neutral" :
                    "warning"
                }>
                    {enRetard(row) ? "En retard" :
                     row.statut === "retourne" ? "Retourné" :
                     row.statut === "annule" ? "Annulé" :
                     "En cours"}
                </Badge>
            )
        },
        {
            key: "actions",
            label: "Actions",
            render: row => (
                <div className="flex gap-2">
                    {row.statut === "en_cours" && (
                        <>
                            <Button
                                icon={CheckCircle}
                                variant="success"
                                disabled={saving}
                                onClick={() => action(row, "retour")}
                            >
                                Retour
                            </Button>

                            <Button
                                icon={XCircle}
                                variant="secondary"
                                disabled={saving}
                                onClick={() => action(row, "annuler")}
                            >
                                Annuler
                            </Button>
                        </>
                    )}

                    {row.statut === "annule" && (
                        <Button
                            icon={Trash2}
                            variant="danger"
                            disabled={saving}
                            onClick={() => action(row, "supprimer")}
                        >
                            Supprimer
                        </Button>
                    )}
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="page-title">
                        Gestion des emprunts
                    </h1>
                    <p className="page-subtitle">
                        Gérez les emprunts, retours et retards.
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        icon={RefreshCw}
                        loading={loading}
                        onClick={load}
                    >
                        Actualiser
                    </Button>

                    <Button
                        icon={Plus}
                        disabled={loading || Boolean(error)}
                        onClick={() => {
                            setForm(initialForm);
                            setOpen(true);
                        }}
                    >
                        Nouvel emprunt
                    </Button>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Total historique"
                    value={rows.length}
                    icon={BookMarked}
                />

                <StatCard
                    title="En cours"
                    value={rows.filter(r => r.statut === "en_cours").length}
                    icon={Clock}
                    color="orange"
                />

                <StatCard
                    title="Retournés"
                    value={rows.filter(r => r.statut === "retourne").length}
                    icon={CheckCircle}
                    color="green"
                />

                <StatCard
                    title="En retard"
                    value={rows.filter(enRetard).length}
                    icon={AlertTriangle}
                    color="red"
                />
            </div>

            <div className="panel overflow-hidden p-0">
                <div className="flex flex-wrap gap-3 border-b border-slate-200 p-5">
                    <input
                        className="input-field max-w-md"
                        placeholder="Rechercher un lecteur ou un livre..."
                        value={search}
                        onChange={e => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                    />

                    <select
                        className="input-field max-w-52"
                        value={statut}
                        onChange={e => {
                            setStatut(e.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="tous">Tous les statuts</option>
                        <option value="en_cours">En cours</option>
                        <option value="retourne">Retournés</option>
                        <option value="annule">Annulés</option>
                        <option value="retard">En retard</option>
                    </select>
                </div>

                {loading ? <Loader /> : error ? (
                    <p className="p-5 text-red-600">{error}</p>
                ) : (
                    <>
                        <DataTable
                            columns={columns}
                            data={filtered.slice(
                                (currentPage - 1) * pageSize,
                                currentPage * pageSize
                            )}
                        />

                        <Pagination
                            page={currentPage}
                            total={filtered.length}
                            pageSize={pageSize}
                            onChange={setPage}
                        />
                    </>
                )}
            </div>

            <Modal
                open={open}
                title="Nouvel emprunt"
                onClose={() => !saving && setOpen(false)}
            >
                <form onSubmit={create} className="space-y-5">
                    <div>
                        <label className="field-label">Lecteur *</label>
                        <select
                            required
                            className="input-field"
                            value={form.lecteurId}
                            onChange={e => setForm({
                                ...form,
                                lecteurId: e.target.value
                            })}
                        >
                            <option value="">Choisir un lecteur</option>

                            {lecteurs.map(l => (
                                <option key={l._id} value={l._id}>
                                    {l.nom}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="field-label">Livre disponible *</label>
                        <select
                            required
                            className="input-field"
                            value={form.livreId}
                            onChange={e => setForm({
                                ...form,
                                livreId: e.target.value
                            })}
                        >
                            <option value="">Choisir un livre</option>

                            {livres.filter(l => l.disponible).map(l => (
                                <option key={l._id} value={l._id}>
                                    {l.titre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="field-label">
                            Date de retour prévue *
                        </label>

                        <input
                            required
                            type="datetime-local"
                            className="input-field"
                            value={form.dateRetourPrevue}
                            onChange={e => setForm({
                                ...form,
                                dateRetourPrevue: e.target.value
                            })}
                        />
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            disabled={saving}
                            onClick={() => setOpen(false)}
                        >
                            Annuler
                        </Button>

                        <Button type="submit" loading={saving}>
                            Enregistrer
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
