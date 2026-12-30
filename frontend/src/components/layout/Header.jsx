import {
    Menu,
    CircleUserRound,
    GraduationCap
} from "lucide-react";

import { useLecteur } from "../../context/LecteurContext";

export default function Header({ onMenuClick }) {

    const {
        lecteurs,
        lecteurId,
        setLecteurId,
        loading
    } = useLecteur();

    return (
        <header className="
            sticky top-0 z-20 flex min-h-20
            items-center justify-between gap-4
            border-b border-slate-200 bg-white
            px-4 py-3 md:px-8
        ">
            <div className="flex items-center gap-3">
                <button
                    onClick={onMenuClick}
                    className="rounded-lg p-2 lg:hidden"
                    aria-label="Ouvrir le menu"
                >
                    <Menu size={24} />
                </button>

                <GraduationCap
                    size={25}
                    className="hidden text-blue-600 md:block"
                />

                <div className="hidden sm:block">
                    <p className="font-semibold">
                        Bibliothèque Universitaire
                    </p>

                    <p className="text-xs text-slate-500">
                        Plateforme de gestion intelligente
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div>
                    <label
                        htmlFor="lecteur-actif"
                        className="
                            block text-[11px] font-medium
                            text-slate-500
                        "
                    >
                        Lecteur actif
                    </label>

                    <select
                        id="lecteur-actif"
                        value={lecteurId}
                        disabled={loading}
                        onChange={event =>
                            setLecteurId(event.target.value)
                        }
                        className="
                            max-w-40 rounded-lg border
                            border-slate-200 px-3 py-2
                            text-sm md:max-w-64
                        "
                    >
                        <option value="">
                            Sélectionner un lecteur
                        </option>

                        {lecteurs.map(lecteur => (
                            <option
                                key={lecteur._id}
                                value={lecteur._id}
                            >
                                {lecteur.nom}
                            </option>
                        ))}
                    </select>
                </div>

                <CircleUserRound
                    size={34}
                    className="hidden text-slate-400 sm:block"
                />
            </div>
        </header>
    );
}