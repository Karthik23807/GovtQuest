import axios from "axios";
import i18n from "../i18n";

export const SESSION_INVALIDATED_EVENT = "govtquest:session-invalidated";

const SAFE_METHODS = new Set(["get", "head", "options"]);
const DEV_CSRF_COOKIE = "gq_csrf";
const PROD_CSRF_COOKIE = "__Host-gq_csrf";

const PUBLIC_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/verify-email",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/verify-reset-otp",
  "/auth/resend-reset-otp",
  "/auth/reset-password",
  "/auth/csrf-token",
  "/v1/auth/login",
  "/v1/auth/signup",
  "/v1/auth/verify-email",
  "/v1/auth/resend-otp",
  "/v1/auth/forgot-password",
  "/v1/auth/verify-reset-otp",
  "/v1/auth/resend-reset-otp",
  "/v1/auth/reset-password",
  "/v1/auth/csrf-token",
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

function isLogoutEndpoint(url) {
  const path = normalizeRequestPath(url);
  return path === "/auth/logout" || path === "/v1/auth/logout";
}

function readCookie(name) {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(prefix)) continue;
    const rawValue = trimmed.slice(prefix.length);
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

function getCsrfTokenFromCookie() {
  const isHttps = typeof window !== "undefined" && window.location?.protocol === "https:";
  if (isHttps) {
    return readCookie(PROD_CSRF_COOKIE);
  }
  return readCookie(PROD_CSRF_COOKIE) || readCookie(DEV_CSRF_COOKIE);
}

function setRequestHeader(config, name, value) {
  config.headers = config.headers || {};
  if (typeof config.headers.set === "function") {
    config.headers.set(name, value);
    return;
  }
  config.headers[name] = value;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 15000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let csrfRequestPromise = null;

async function fetchCsrfToken() {
  if (!csrfRequestPromise) {
    csrfRequestPromise = api
      .get("/auth/csrf-token", { _skipSessionInvalidation: true })
      .then((response) => getCsrfTokenFromCookie() || response?.data?.data?.csrfToken || null)
      .finally(() => {
        csrfRequestPromise = null;
      });
  }
  return csrfRequestPromise;
}

async function getOrFetchCsrfToken() {
  return getCsrfTokenFromCookie() || fetchCsrfToken();
}

api.interceptors.request.use(async (config) => {
  const method = String(config.method || "get").toLowerCase();
  if (!SAFE_METHODS.has(method)) {
    const csrfToken = await getOrFetchCsrfToken();
    if (csrfToken) {
      setRequestHeader(config, "X-CSRF-Token", csrfToken);
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const method = String(config?.method || "get").toLowerCase();
    if (
      error?.response?.status === 403
      && error?.response?.data?.error?.code === "CSRF_TOKEN_INVALID"
      && config
      && !config._csrfRetried
      && !SAFE_METHODS.has(method)
    ) {
      config._csrfRetried = true;
      const freshToken = await fetchCsrfToken();
      if (freshToken) {
        setRequestHeader(config, "X-CSRF-Token", freshToken);
        return api(config);
      }
    }

    if (
      error?.response?.status === 401
      && !config?._skipSessionInvalidation
      && !isPublicAuthEndpoint(config?.url)
      && !isLogoutEndpoint(config?.url)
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
