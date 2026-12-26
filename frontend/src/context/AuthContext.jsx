import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import api, { SESSION_INVALIDATED_EVENT } from "../lib/axiosClient";

// This file exports the context hook alongside its provider component.
/* eslint-disable react-refresh/only-export-components */

const AuthContext = createContext(null);
const LEGACY_AUTH_STORAGE_KEY = "govtquest_auth";
const AUTH_SYNC_CHANNEL = "govtquest_auth_sync";
const AUTH_SYNC_STORAGE_KEY = "govtquest_auth_sync";
const PENDING_SIGNUP_KEY = "govtquest_pending_signup";

function clearLegacyAuthStorage() {
  for (const getStorage of [() => localStorage, () => sessionStorage]) {
    try {
      getStorage().removeItem(LEGACY_AUTH_STORAGE_KEY);
    } catch {
      // Storage may be unavailable in a restricted browser context.
    }
  }
}

export function readPendingSignup() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_SIGNUP_KEY) || "null");
  } catch {
    try {
      sessionStorage.removeItem(PENDING_SIGNUP_KEY);
    } catch {
      // Ignore storage errors in restricted browser contexts.
    }
    return null;
  }
}

export function clearPendingSignup() {
  try {
    sessionStorage.removeItem(PENDING_SIGNUP_KEY);
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const syncChannelRef = useRef(null);

  const broadcastAuthEvent = useCallback((type) => {
    try {
      syncChannelRef.current?.postMessage({ type });
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts.
    }
    try {
      localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify({ type, at: Date.now() }));
      localStorage.removeItem(AUTH_SYNC_STORAGE_KEY);
    } catch {
      // Storage may be unavailable in a restricted browser context.
    }
  }, []);

  const loadSessionUser = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me", { _skipSessionInvalidation: true });
      return { ok: true, user: data.data };
    } catch (error) {
      return { ok: false, status: error?.response?.status };
    }
  }, []);

  useEffect(() => {
    let active = true;
    clearLegacyAuthStorage();

    async function validateSavedSession() {
      const result = await loadSessionUser();
      if (!active) return;
      if (result.ok) {
        setUser(result.user);
      } else {
        setUser(null);
      }
      setIsSessionLoading(false);
    }

    validateSavedSession();
    return () => {
      active = false;
    };
  }, [loadSessionUser]);

  useEffect(() => {
    let active = true;

    const handleSyncType = async (type) => {
      if (type === "logout") {
        clearLegacyAuthStorage();
        setUser(null);
        setIsSessionLoading(false);
        return;
      }
      if (type === "login") {
        const result = await loadSessionUser();
        if (!active) return;
        setUser(result.ok ? result.user : null);
        setIsSessionLoading(false);
      }
    };

    const handleInvalidSession = () => {
      clearLegacyAuthStorage();
      setUser(null);
      setIsSessionLoading(false);
    };

    const handleStorageSync = (event) => {
      if (event.storageArea !== localStorage || event.key !== AUTH_SYNC_STORAGE_KEY || !event.newValue) {
        return;
      }
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed?.type) {
          void handleSyncType(parsed.type);
        }
      } catch {
        // Ignore malformed cross-tab sync payloads.
      }
    };

    let channel = null;
    if (typeof BroadcastChannel === "function") {
      try {
        channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
        syncChannelRef.current = channel;
        channel.onmessage = (event) => {
          if (event?.data?.type) {
            void handleSyncType(event.data.type);
          }
        };
      } catch {
        channel = null;
      }
    }

    window.addEventListener(SESSION_INVALIDATED_EVENT, handleInvalidSession);
    window.addEventListener("storage", handleStorageSync);
    return () => {
      active = false;
      if (channel) {
        channel.close();
        if (syncChannelRef.current === channel) {
          syncChannelRef.current = null;
        }
      }
      window.removeEventListener(SESSION_INVALIDATED_EVENT, handleInvalidSession);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [loadSessionUser]);

  const signup = useCallback(async (values) => {
    const { data } = await api.post("/auth/signup", values);
    const pending = data.data;
    try {
      sessionStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify(pending));
    } catch {
      // Navigation state still carries the verification details when storage is unavailable.
    }
    return pending;
  }, []);

  const verifyEmail = useCallback(async (email, otp, password) => {
    const { data } = await api.post("/auth/verify-email", { email, otp, password });
    clearPendingSignup();
    return data.data;
  }, []);

  const resendOtp = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/resend-otp", { email, password });
    const pending = readPendingSignup();
    if (pending && data?.data?.expiresAt) {
      try {
        sessionStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify({ ...pending, ...data.data, email }));
      } catch {
        // Ignore storage errors in restricted browser contexts.
      }
    }
    return data.data;
  }, []);

  const login = useCallback(async (credentials, { remember = false } = {}) => {
    const { data } = await api.post("/auth/login", {
      ...credentials,
      remember: Boolean(remember),
    });
    clearPendingSignup();
    clearLegacyAuthStorage();
    setUser(data.data.user);
    setIsSessionLoading(false);
    broadcastAuthEvent("login");
    return data.data.user;
  }, [broadcastAuthEvent]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout", null, { timeout: 5000 });
    } catch {
      // Clear local session state even if server revocation fails.
    } finally {
      clearPendingSignup();
      clearLegacyAuthStorage();
      setUser(null);
      setIsSessionLoading(false);
      broadcastAuthEvent("logout");
    }
  }, [broadcastAuthEvent]);

  const value = {
    user,
    isAuthenticated: !isSessionLoading && Boolean(user),
    isSessionLoading,
    login,
    signup,
    verifyEmail,
    resendOtp,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
