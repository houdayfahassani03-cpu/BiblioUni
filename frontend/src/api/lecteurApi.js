import api from "./axios";

export const lecteurApi = {
    getAll: () => api.get("/lecteurs"),

    getById: id => api.get(`/lecteurs/${id}`),

    create: data => api.post("/lecteurs", data),

    update: (id, data) =>
        api.put(`/lecteurs/${id}`, data),

    remove: id => api.delete(`/lecteurs/${id}`)
};