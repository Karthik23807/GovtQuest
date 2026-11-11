import axios from "axios";

const AUTH_STORAGE_KEY = "govtquest_auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  try {
    const session = JSON.parse(sessionStorage.getItem(AUTH_STORAGE_KEY) || "null");
    if (session?.token) config.headers.Authorization = `Bearer ${session.token}`;
  } catch {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
  }
  return config;
});

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.error?.message || fallback;
}

export default api;
