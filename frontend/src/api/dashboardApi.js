import api from "./axios";

export const dashboardApi = {
    getAll: () => api.get("/dashboard"),

    getStatistiques: () =>
        api.get("/dashboard/statistiques"),

    getMensuels: () =>
        api.get("/dashboard/emprunts-mensuels"),

    getTopLivres: () =>
        api.get("/dashboard/top-livres"),

    getRetards: () =>
        api.get("/dashboard/retards"),

    getRepartition: () =>
        api.get("/dashboard/repartition"),

    getLivresParTheme: () =>
        api.get("/dashboard/livres-par-theme")
};