import { Loader2 } from "lucide-react";

export default function Loader({
    message = "Chargement des données..."
}) {
    return (
        <div className="
            flex min-h-64 flex-col items-center
            justify-center gap-4
        ">
            <Loader2
                size={36}
                className="animate-spin text-blue-600"
            />

            <p className="text-sm text-slate-500">
                {message}
            </p>
        </div>
    );
}