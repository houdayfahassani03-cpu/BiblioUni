import { formatNumber } from "../../utils/formatters";

const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    purple: "bg-violet-50 text-violet-600",
    red: "bg-red-50 text-red-600",
    orange: "bg-orange-50 text-orange-600",
    cyan: "bg-cyan-50 text-cyan-600"
};

export default function StatCard({
    title,
    value,
    icon: Icon,
    color = "blue",
    description
}) {
    return (
        <div className="
            panel transition hover:shadow-md
        ">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`
                    rounded-xl p-3 ${colors[color]}
                `}>
                    <Icon size={22} />
                </div>
            </div>

            <h3 className="
                mt-4 text-3xl font-bold
                tracking-tight text-slate-900
            ">
                {formatNumber(value)}
            </h3>

            {description && (
                <p className="mt-2 text-xs text-slate-500">
                    {description}
                </p>
            )}
        </div>
    );
}