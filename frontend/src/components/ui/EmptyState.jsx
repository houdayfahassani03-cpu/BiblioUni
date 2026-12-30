import { Inbox } from "lucide-react";

export default function EmptyState({
    title = "Aucune donnée",
    message = "Aucun résultat disponible.",
    icon: Icon = Inbox
}) {
    return (
        <div className="
            flex flex-col items-center
            justify-center px-6 py-16 text-center
        ">
            <div className="
                mb-4 rounded-full bg-slate-100 p-5
            ">
                <Icon
                    size={32}
                    className="text-slate-400"
                />
            </div>

            <h3 className="font-semibold text-slate-800">
                {title}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
                {message}
            </p>
        </div>
    );
}