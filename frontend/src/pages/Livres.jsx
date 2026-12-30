
import { useState, useEffect } from "react";
import { BookOpen } from "lucide-react";

import CrudPage from "../components/ui/CrudPage";
import Badge from "../components/ui/Badge";
import Loader from "../components/ui/Loader";
import Button from "../components/ui/Button";

import { livreApi } from "../api/livreApi";
import { themeApi } from "../api/themeApi";

const columns = [
    {
        key: "titre",
        label: "Livre",
        render: row => (
            <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <BookOpen size={21} />
                </div>

                <div>
                    <p className="font-semibold">
                        {row.titre}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                        {row.auteur}
                    </p>
                </div>
            </div>
        )
    },
    {
        key: "themeIds",
        label: "Thèmes",
        render: row => (
            <div className="flex max-w-72 flex-wrap gap-1">
                {(row.themeIds || []).map(theme => (
                    <Badge
                        key={theme._id || theme}
                        variant="info"
                    >
                        {theme.nom || theme}
                    </Badge>
                ))}
            </div>
        )
    },
    {
        key: "disponible",
        label: "Disponibilité",
        render: row => (
            <Badge variant={
                row.disponible ? "success" : "warning"
            }>
                {row.disponible
                    ? "Disponible"
                    : "Emprunté"
                }
            </Badge>
        )
    }
];

export default function Livres() {

    const [themes, setThemes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadThemes = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await themeApi.getAll();
            setThemes(response.data || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadThemes();
    }, []);

    if (loading) return <Loader />;

    if (error) {
        return (
            <div className="panel space-y-4">
                <p className="text-red-600">{error}</p>
                <Button onClick={loadThemes}>
                    Réessayer
                </Button>
            </div>
        );
    }

    const fields = [
        {
            name: "titre",
            label: "Titre du livre",
            placeholder: "Ex : Clean Code",
            required: true,
            maxLength: 250
        },
        {
            name: "auteur",
            label: "Auteur",
            placeholder: "Ex : Robert C. Martin",
            required: true,
            maxLength: 150
        },
        {
            name: "themeIds",
            label: "Thèmes associés",
            type: "multiselect",
            options: themes.map(theme => ({
                value: theme._id,
                label: theme.nom
            }))
        }
    ];

    return (
        <CrudPage
            title="Catalogue des livres"
            subtitle="Gérez les ouvrages et leur classification."
            entity="Livre"
            api={livreApi}
            columns={columns}
            fields={fields}
            initialValues={{
                titre: "",
                auteur: "",
                themeIds: []
            }}
            searchText={row =>
                `${row.titre} ${row.auteur} ${
                    (row.themeIds || [])
                        .map(theme => theme.nom || "")
                        .join(" ")
                }`
            }
            toForm={row => ({
                titre: row.titre,
                auteur: row.auteur,
                themeIds: (row.themeIds || [])
                    .map(theme => theme._id || theme)
            })}
            toPayload={form => ({
                titre: form.titre.trim(),
                auteur: form.auteur.trim(),
                themeIds: form.themeIds || []
            })}
        />
    );
}
