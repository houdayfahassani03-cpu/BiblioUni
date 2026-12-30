import api from "./axios";

export const empruntApi = {
    getAll: (params = {}) =>
        api.get("/emprunts", { params }),

    getById: id =>
        api.get(`/emprunts/${id}`),

    getRetards: () =>
        api.get("/emprunts/retards"),

    create: data =>
        api.post("/emprunts", data),

    retourner: id =>
        api.patch(`/emprunts/${id}/retour`),

    annuler: id =>
        api.patch(`/emprunts/${id}/annuler`),

    remove: id =>
        api.delete(`/emprunts/${id}`)
};