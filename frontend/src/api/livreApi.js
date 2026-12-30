import api from "./axios";

export const livreApi = {
    getAll: () => api.get("/livres"),

    getById: id => api.get(`/livres/${id}`),

    create: data => api.post("/livres", data),

    update: (id, data) =>
        api.put(`/livres/${id}`, data),

    remove: id => api.delete(`/livres/${id}`)
};