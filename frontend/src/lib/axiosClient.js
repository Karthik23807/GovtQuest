import axios from "axios";

const AUTH_STORAGE_KEY = "govtquest_auth";
export const SESSION_INVALIDATED_EVENT = "govtquest:session-invalidated";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  for (const storage of [localStorage, sessionStorage]) {
    try {
      const session = JSON.parse(storage.getItem(AUTH_STORAGE_KEY) || "null");
      if (session?.token) {
        config.headers.Authorization = `Bearer ${session.token}`;
        break;
      }
    } catch {
      storage.removeItem(AUTH_STORAGE_KEY);
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && error?.config?.headers?.Authorization) {
      window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const apiError = error?.response?.data?.error;
  const validationMessage = Array.isArray(apiError?.details)
    ? apiError.details.find((issue) => typeof issue?.message === "string")?.message
    : null;

  if (validationMessage) return validationMessage;
  if (apiError?.message) return apiError.message;
  if (error?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (error?.request) return "We couldn't reach the server. Check your connection and try again.";
  return fallback;
}

export default api;
