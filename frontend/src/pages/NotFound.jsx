import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
    return (
        <div className="
            flex min-h-[70vh] flex-col
            items-center justify-center text-center
        ">
            <h1 className="
                text-8xl font-bold text-blue-600
            ">
                404
            </h1>

            <h2 className="mt-4 text-2xl font-bold">
                Page introuvable
            </h2>

            <p className="mt-2 text-slate-500">
                Cette page n'existe pas.
            </p>

            <Link
                to="/"
                className="
                    mt-6 flex items-center gap-2
                    rounded-xl bg-blue-600
                    px-5 py-3 text-white
                "
            >
                <ArrowLeft size={18} />
                Retour au dashboard
            </Link>
        </div>
    );
}