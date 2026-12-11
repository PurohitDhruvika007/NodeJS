
import axios from "axios";
import { API_CONFIG } from "../utils/constants";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: API_CONFIG.TIMEOUT,
    withCredentials: true,
    headers: {
        Accept: "application/json"
    }
});

export default api;
