
import { Tags } from "lucide-react";

import CrudPage from "../components/ui/CrudPage";
import { themeApi } from "../api/themeApi";

const columns = [
    {
        key: "nom",
        label: "Nom du thème",
        render: row => (
            <div className="flex items-center gap-3">
                <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                    <Tags size={20} />
                </div>

                <span className="font-semibold">
                    {row.nom}
                </span>
            </div>
        )
    },
    {
        key: "_id",
        label: "Identifiant",
        render: row => (
            <span className="font-mono text-xs text-slate-400">
                {row._id}
            </span>
        )
    }
];

const fields = [
    {
        name: "nom",
        label: "Nom du thème",
        placeholder: "Ex : Intelligence artificielle",
        required: true,
        minLength: 2,
        maxLength: 100
    }
];

export default function Themes() {
    return (
        <CrudPage
            title="Gestion des thèmes"
            subtitle="Organisez les livres par catégories thématiques."
            entity="Thème"
            api={themeApi}
            columns={columns}
            fields={fields}
            initialValues={{ nom: "" }}
            searchText={row => row.nom}
            toForm={row => ({
                nom: row.nom
            })}
            toPayload={form => ({
                nom: form.nom.trim()
            })}
        />
    );
}
