import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import api, { SESSION_INVALIDATED_EVENT } from "../lib/axiosClient";

// This file exports the context hook alongside its provider component.
/* eslint-disable react-refresh/only-export-components */

const AuthContext = createContext(null);
const STORAGE_KEY = "govtquest_auth";
const PENDING_SIGNUP_KEY = "govtquest_pending_signup";

function readSession() {
  for (const getStorage of [() => localStorage, () => sessionStorage]) {
    try {
      const storage = getStorage();
      const saved = storage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      try {
        getStorage().removeItem(STORAGE_KEY);
      } catch {
        // Storage may be unavailable in a restricted browser context.
      }
    }
  }
  return null;
}

function isStoredLocally(token) {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return stored?.token === token;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return false;
  }
}

export function readPendingSignup() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_SIGNUP_KEY) || "null");
  } catch {
    sessionStorage.removeItem(PENDING_SIGNUP_KEY);
    return null;
  }
}

export function clearPendingSignup() {
  sessionStorage.removeItem(PENDING_SIGNUP_KEY);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const initialSession = useRef(session);

  const persist = useCallback((nextSession, remember = false) => {
    setSession(nextSession);
    for (const getStorage of [() => localStorage, () => sessionStorage]) {
      try {
        getStorage().removeItem(STORAGE_KEY);
      } catch {
        // Storage may be unavailable in a restricted browser context.
      }
    }
    if (!nextSession) return;

    try {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      if (remember) {
        try {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
        } catch {
          // Keep the in-memory session if browser storage is disabled.
        }
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const savedSession = initialSession.current;

    async function validateSavedSession() {
      if (!savedSession?.token) {
        if (active) setIsSessionLoading(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");
        if (!active) return;
        persist(
          { token: savedSession.token, user: data.data },
          isStoredLocally(savedSession.token),
        );
      } catch (error) {
        if (!active) return;
        const status = error?.response?.status;
        if (status === 401 || status === 403) {
          persist(null);
        }
      } finally {
        if (active) setIsSessionLoading(false);
      }
    }

    validateSavedSession();
    return () => {
      active = false;
    };
  }, [persist]);

  useEffect(() => {
    const handleInvalidSession = () => {
      persist(null);
      setIsSessionLoading(false);
    };
    const handleStorageSync = (event) => {
      if (event.storageArea !== localStorage || event.key !== STORAGE_KEY) return;
      if (!event.newValue) {
        setSession(null);
        setIsSessionLoading(false);
        return;
      }
      try {
        const parsed = JSON.parse(event.newValue);
        setSession(parsed?.token ? parsed : null);
      } catch {
        setSession(null);
      }
      setIsSessionLoading(false);
    };
    window.addEventListener(SESSION_INVALIDATED_EVENT, handleInvalidSession);
    window.addEventListener("storage", handleStorageSync);
    return () => {
      window.removeEventListener(SESSION_INVALIDATED_EVENT, handleInvalidSession);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [persist]);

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

  const verifyEmail = useCallback(async (email, otp) => {
    const { data } = await api.post("/auth/verify-email", { email, otp });
    clearPendingSignup();
    return data.data;
  }, []);

  const resendOtp = useCallback(async (email) => {
    const { data } = await api.post("/auth/resend-otp", { email });
    const pending = readPendingSignup();
    if (pending) {
      sessionStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify({ ...pending, ...data.data, email }));
    }
    return data.data;
  }, []);

  const login = useCallback(async (credentials, { remember = false } = {}) => {
    const { data } = await api.post("/auth/login", credentials);
    clearPendingSignup();
    persist(data.data, remember);
    setIsSessionLoading(false);
    return data.data.user;
  }, [persist]);

  const logout = useCallback(() => {
    clearPendingSignup();
    persist(null);
    setIsSessionLoading(false);
  }, [persist]);

  const value = {
    user: session?.user || null,
    token: session?.token || null,
    isAuthenticated: !isSessionLoading && Boolean(session?.token && session?.user),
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
