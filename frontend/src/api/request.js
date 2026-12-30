import axios from "axios";

const client = axios.create({
    baseURL: import.meta.env.VITE_API_URL
        || "http://localhost:5001/api",
    timeout: 30000
});

export async function request(
    path,
    method = "GET",
    data = undefined
) {
    try {
        const response = await client.request({
            url: path,
            method,
            data
        });

        return response.data.data;

    } catch (error) {
        throw new Error(
            error.response?.data?.message
            || error.message
        );
    }
}