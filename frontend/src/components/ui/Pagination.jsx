import {
    ChevronLeft,
    ChevronRight
} from "lucide-react";

export default function Pagination({
    page,
    total,
    pageSize = 10,
    onChange
}) {
    const totalPages = Math.max(
        1,
        Math.ceil(total / pageSize)
    );

    return (
        <div className="
            flex flex-wrap items-center
            justify-between gap-3 border-t
            border-slate-200 px-5 py-4
        ">
            <p className="text-sm text-slate-500">
                {total === 0 ? 0 : (page - 1) * pageSize + 1}
                {" – "}
                {Math.min(page * pageSize, total)}
                {" sur "}{total} résultats
            </p>

            <div className="flex items-center gap-3">
                <button
                    disabled={page <= 1}
                    onClick={() => onChange(page - 1)}
                    className="
                        rounded-lg border border-slate-200
                        p-2 hover:bg-slate-50
                    "
                >
                    <ChevronLeft size={18} />
                </button>

                <span className="text-sm font-medium">
                    {page} / {totalPages}
                </span>

                <button
                    disabled={page >= totalPages}
                    onClick={() => onChange(page + 1)}
                    className="
                        rounded-lg border border-slate-200
                        p-2 hover:bg-slate-50
                    "
                >
                    <ChevronRight size={18} />
                </button>
            </div>
        </div>
    );
}