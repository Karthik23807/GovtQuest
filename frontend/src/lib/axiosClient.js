import axios from "axios";
import i18n from "../i18n";

const AUTH_STORAGE_KEY = "govtquest_auth";
export const SESSION_INVALIDATED_EVENT = "govtquest:session-invalidated";

const PUBLIC_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/verify-email",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/verify-reset-otp",
  "/auth/resend-reset-otp",
  "/auth/reset-password",
  "/v1/auth/login",
  "/v1/auth/signup",
  "/v1/auth/verify-email",
  "/v1/auth/resend-otp",
  "/v1/auth/forgot-password",
  "/v1/auth/verify-reset-otp",
  "/v1/auth/resend-reset-otp",
  "/v1/auth/reset-password",
  "/contact",
]);

function normalizeRequestPath(url = "") {
  const withoutOrigin = String(url).replace(/^https?:\/\/[^/]+/i, "");
  const withoutQuery = withoutOrigin.split(/[?#]/)[0];
  const withoutApiPrefix = withoutQuery.startsWith("/api/") ? withoutQuery.slice(4) : withoutQuery;
  return withoutApiPrefix.startsWith("/") ? withoutApiPrefix : `/${withoutApiPrefix}`;
}

export function isPublicAuthEndpoint(url) {
  return PUBLIC_ENDPOINTS.has(normalizeRequestPath(url));
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (isPublicAuthEndpoint(config.url)) {
    return config;
  }

  for (const storage of [localStorage, sessionStorage]) {
    try {
      const session = JSON.parse(storage.getItem(AUTH_STORAGE_KEY) || "null");
      if (session?.token) {
        config.headers.Authorization = `Bearer ${session.token}`;
        break;
      }
    } catch {
      try {
        storage.removeItem(AUTH_STORAGE_KEY);
      } catch {
        // Ignore storage errors in restricted browser contexts.
      }
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error?.response?.status === 401
      && error?.config?.headers?.Authorization
      && !isPublicAuthEndpoint(error?.config?.url)
    ) {
      window.dispatchEvent(new Event(SESSION_INVALIDATED_EVENT));
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error, fallback) {
  const defaultFallback = fallback || i18n.t("errors.UNKNOWN_ERROR", {
    defaultValue: "Something went wrong. Please try again.",
  });
  const apiError = error?.response?.data?.error;
  const firstIssue = Array.isArray(apiError?.details) ? apiError.details[0] : null;

  if (firstIssue?.code && i18n.exists(`validation.${firstIssue.code}`)) {
    return i18n.t(`validation.${firstIssue.code}`);
  }
  if (typeof firstIssue?.message === "string") {
    return firstIssue.message;
  }
  if (apiError?.code && i18n.exists(`errors.${apiError.code}`)) {
    return i18n.t(`errors.${apiError.code}`, apiError.details || {});
  }
  if (apiError?.message) return apiError.message;
  if (error?.code === "ECONNABORTED") {
    return i18n.t("errors.REQUEST_TIMEOUT", {
      defaultValue: "The request timed out. Please try again.",
    });
  }
  if (error?.request) {
    return i18n.t("errors.NETWORK_ERROR", {
      defaultValue: "We couldn't reach the server. Check your connection and try again.",
    });
  }
  return defaultFallback;
}

export default api;
