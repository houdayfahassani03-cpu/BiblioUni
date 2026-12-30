import EmptyState from "./EmptyState";

export default function DataTable({
    columns = [],
    data = []
}) {
    if (data.length === 0) {
        return <EmptyState />;
    }

    return (
        <div className="overflow-x-auto">
            <table className="
                w-full whitespace-nowrap
                text-left text-sm
            ">
                <thead className="bg-slate-50">
                    <tr>
                        {columns.map(column => (
                            <th
                                key={column.key}
                                className="
                                    px-5 py-4 font-semibold
                                    text-slate-600
                                "
                            >
                                {column.label}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                    {data.map((row, index) => (
                        <tr
                            key={row._id || row.id || index}
                            className="hover:bg-slate-50"
                        >
                            {columns.map(column => (
                                <td
                                    key={column.key}
                                    className="
                                        px-5 py-4
                                        text-slate-700
                                    "
                                >
                                    {column.render
                                        ? column.render(row)
                                        : row[column.key] ?? "—"
                                    }
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}