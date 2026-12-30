import api from "./axios";

export const themeApi = {
    getAll: () => api.get("/themes"),

    getById: id => api.get(`/themes/${id}`),

    create: data => api.post("/themes", data),

    update: (id, data) =>
        api.put(`/themes/${id}`, data),

    remove: id => api.delete(`/themes/${id}`)
};