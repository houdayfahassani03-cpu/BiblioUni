
import { UserRound } from "lucide-react";

import CrudPage from "../components/ui/CrudPage";
import { lecteurApi } from "../api/lecteurApi";
import { useLecteur } from "../context/LecteurContext";

const columns = [
    {
        key: "nom",
        label: "Nom complet",
        render: row => (
            <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-50 p-3 text-blue-600">
                    <UserRound size={19} />
                </div>
                <span className="font-semibold">
                    {row.nom}
                </span>
            </div>
        )
    },
    {
        key: "email",
        label: "Adresse email"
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
        label: "Nom complet",
        placeholder: "Ex : Ahmed Amine",
        required: true,
        minLength: 2
    },
    {
        name: "email",
        label: "Adresse email",
        type: "email",
        placeholder: "lecteur@example.com"
    }
];

export default function Lecteurs() {

    const { refreshLecteurs } = useLecteur();

    return (
        <CrudPage
            title="Gestion des lecteurs"
            subtitle="Consultez et gérez les lecteurs de la bibliothèque."
            entity="Lecteur"
            api={lecteurApi}
            columns={columns}
            fields={fields}
            initialValues={{
                nom: "",
                email: ""
            }}
            searchText={row =>
                `${row.nom} ${row.email || ""}`
            }
            toForm={row => ({
                nom: row.nom,
                email: row.email || ""
            })}
            toPayload={form => ({
                nom: form.nom.trim(),
                ...(form.email.trim()
                    ? { email: form.email.trim() }
                    : {}
                )
            })}
            onUpdated={refreshLecteurs}
        />
    );
}
