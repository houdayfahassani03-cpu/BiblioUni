import api from "./axios";

export const syncApi = {
    getStatus: () => api.get("/sync/status"),

    getHealth: () => api.get("/health")
};