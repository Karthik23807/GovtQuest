import { createContext, useContext, useState, useCallback } from "react";
import api from "../lib/axiosClient";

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
    persist(data.data, remember);
    return data.data.user;
  }, [persist]);

  const logout = useCallback(() => persist(null), [persist]);

  const value = {
    user: session?.user || null,
    token: session?.token || null,
    isAuthenticated: Boolean(session?.token && session?.user),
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
