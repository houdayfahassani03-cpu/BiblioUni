
import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

import Button from "./Button";
import Modal from "./Modal";
import Loader from "./Loader";
import DataTable from "./DataTable";
import Pagination from "./Pagination";

export default function CrudPage({
    title,
    subtitle,
    entity,
    api,
    columns,
    fields,
    initialValues,
    searchText,
    toForm = row => row,
    toPayload = form => form,
    onUpdated
}) {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [form, setForm] = useState(initialValues);

    const pageSize = 10;

    const load = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await api.getAll();
            setRows(response.data || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, [api]);

    const filtered = rows.filter(row =>
        searchText(row)
            .toLowerCase()
            .includes(search.trim().toLowerCase())
    );

    const currentPage = Math.min(
        page,
        Math.max(1, Math.ceil(filtered.length / pageSize))
    );

    const visibleRows = filtered.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const openCreate = () => {
        setEditing(null);
        setForm({ ...initialValues });
        setModalOpen(true);
    };

    const openEdit = row => {
        setEditing(row);
        setForm(toForm(row));
        setModalOpen(true);
    };

    const save = async event => {
        event.preventDefault();
        setSaving(true);

        try {
            const payload = toPayload(form);

            if (editing) {
                await api.update(editing._id, payload);
            } else {
                await api.create(payload);
            }

            toast.success(
                editing
                    ? "Modification réussie"
                    : "Création réussie"
            );

            setModalOpen(false);
            await load();
            await onUpdated?.();

        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!deleting) return;

        setSaving(true);

        try {
            await api.remove(deleting._id);

            toast.success("Suppression réussie");

            setDeleting(null);
            await load();
            await onUpdated?.();

        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    const tableColumns = [
        ...columns,
        {
            key: "actions",
            label: "Actions",
            render: row => (
                <div className="flex items-center gap-2">
                    <button
                        title="Modifier"
                        aria-label="Modifier"
                        onClick={() => openEdit(row)}
                        className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                    >
                        <Pencil size={17} />
                    </button>

                    <button
                        title="Supprimer"
                        aria-label="Supprimer"
                        onClick={() => setDeleting(row)}
                        className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                    >
                        <Trash2 size={17} />
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="page-title">{title}</h1>
                    <p className="page-subtitle">{subtitle}</p>
                </div>

                <Button icon={Plus} onClick={openCreate}>
                    Ajouter
                </Button>
            </div>

            <div className="panel">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm text-slate-500">
                            Total des enregistrements
                        </p>
                        <p className="mt-1 text-3xl font-bold">
                            {rows.length}
                        </p>
                    </div>

                    <Button
                        variant="outline"
                        icon={RefreshCw}
                        loading={loading}
                        onClick={load}
                    >
                        Actualiser
                    </Button>
                </div>
            </div>

            <div className="panel overflow-hidden p-0">
                <div className="border-b border-slate-200 p-5">
                    <div className="relative max-w-md">
                        <Search
                            size={19}
                            className="absolute left-3 top-3.5 text-slate-400"
                        />

                        <input
                            className="input-field pl-10"
                            placeholder="Rechercher..."
                            value={search}
                            onChange={event => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                        />
                    </div>
                </div>

                {loading ? (
                    <Loader />
                ) : error ? (
                    <div className="p-6 text-sm text-red-600">
                        {error}
                    </div>
                ) : (
                    <>
                        <DataTable
                            columns={tableColumns}
                            data={visibleRows}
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
                open={modalOpen}
                title={`${editing ? "Modifier" : "Ajouter"} : ${entity}`}
                onClose={() => !saving && setModalOpen(false)}
            >
                <form onSubmit={save} className="space-y-5">
                    {fields.map(field => (
                        <div key={field.name}>
                            <label
                                htmlFor={field.name}
                                className="field-label"
                            >
                                {field.label}
                                {field.required && " *"}
                            </label>

                            {field.type === "multiselect" ? (
                                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                                    {field.options.map(option => (
                                        <label
                                            key={option.value}
                                            className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-slate-50"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={(form[field.name] || []).includes(option.value)}
                                                onChange={event => {
                                                    setForm(previous => {
                                                        const values = previous[field.name] || [];

                                                        return {
                                                            ...previous,
                                                            [field.name]: event.target.checked
                                                                ? [...values, option.value]
                                                                : values.filter(v => v !== option.value)
                                                        };
                                                    });
                                                }}
                                            />
                                            {option.label}
                                        </label>
                                    ))}
                                </div>
                            ) : (
                                <input
                                    id={field.name}
                                    className="input-field"
                                    type={field.type || "text"}
                                    required={field.required}
                                    minLength={field.minLength}
                                    maxLength={field.maxLength}
                                    placeholder={field.placeholder}
                                    value={form[field.name] ?? ""}
                                    onChange={event =>
                                        setForm(previous => ({
                                            ...previous,
                                            [field.name]: event.target.value
                                        }))
                                    }
                                />
                            )}
                        </div>
                    ))}

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                        <Button
                            variant="secondary"
                            disabled={saving}
                            onClick={() => setModalOpen(false)}
                        >
                            Annuler
                        </Button>

                        <Button type="submit" loading={saving}>
                            Enregistrer
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(deleting)}
                title="Confirmer la suppression"
                onClose={() => !saving && setDeleting(null)}
            >
                <div className="space-y-5">
                    <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                        Voulez-vous vraiment supprimer cet enregistrement ?
                        Cette action est irréversible.
                    </div>

                    <p className="font-semibold">
                        {deleting?.nom || deleting?.titre}
                    </p>

                    <div className="flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            disabled={saving}
                            onClick={() => setDeleting(null)}
                        >
                            Annuler
                        </Button>

                        <Button
                            variant="danger"
                            icon={Trash2}
                            loading={saving}
                            onClick={remove}
                        >
                            Supprimer
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
