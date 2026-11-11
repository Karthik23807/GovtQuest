import { createContext, useContext, useState, useCallback } from "react";
import api from "../lib/axiosClient";

// This file exports the context hook alongside its provider component.
/* eslint-disable react-refresh/only-export-components */

const AuthContext = createContext(null);
const STORAGE_KEY = "govtquest_auth";
const PENDING_SIGNUP_KEY = "govtquest_pending_signup";

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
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

  const persist = useCallback((nextSession) => {
    setSession(nextSession);
    if (nextSession) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    else sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const signup = useCallback(async (values) => {
    const { data } = await api.post("/auth/signup", values);
    const pending = data.data;
    sessionStorage.setItem(PENDING_SIGNUP_KEY, JSON.stringify(pending));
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

  const login = useCallback(async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    persist(data.data);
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
