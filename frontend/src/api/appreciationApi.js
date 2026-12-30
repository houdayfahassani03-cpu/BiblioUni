import api from "./axios";

export const appreciationApi = {
    getAll: () => api.get("/appreciations"),

    getByLecteur: id =>
        api.get(`/appreciations/lecteur/${id}`),

    getByLivre: id =>
        api.get(`/appreciations/livre/${id}`),

    create: data =>
        api.post("/appreciations", data),

    remove: id =>
        api.delete(`/appreciations/${id}`)
};