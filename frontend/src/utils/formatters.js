export const formatNumber = value =>
    new Intl.NumberFormat("fr-FR")
        .format(value ?? 0);

export const formatDate = value => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(date);
};

export const formatDateTime = value => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
};

export const formatMonth = value => {
    if (!value) return "";

    const [year, month] = value.split("-");

    return new Intl.DateTimeFormat("fr-FR", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC"
    }).format(
        new Date(Date.UTC(
            Number(year),
            Number(month) - 1,
            1
        ))
    );
};