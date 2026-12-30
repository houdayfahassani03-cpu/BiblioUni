import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL
        || "http://127.0.0.1:5001/api",

    timeout: 30000,

    headers: {
        "Content-Type": "application/json"
    }
});

api.interceptors.response.use(
    response => response.data,

    error => {
        const message =
            error.response?.data?.message ||
            error.message ||
            "Une erreur est survenue";

        return Promise.reject(new Error(message));
    }
);

export default api;