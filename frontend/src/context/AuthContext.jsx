import { createContext, useContext, useState, useCallback } from "react";

/**
 * DEMO authentication context (frontend only).
 * Replace `login` / `signup` bodies with real API calls later.
 * We intentionally do NOT store passwords anywhere.
 */
const AuthContext = createContext(null);

const STORAGE_KEY = "govtquest_auth_demo";

function readInitialUser() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readInitialUser);

  const persist = (u) => {
    setUser(u);
    if (u) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    else sessionStorage.removeItem(STORAGE_KEY);
  };

  const login = useCallback(async ({ email }) => {
    // DEMO ONLY — no password verification, no backend
    persist({ name: email.split("@")[0], email });
  }, []);

  const signup = useCallback(async ({ name, email }) => {
    // DEMO ONLY
    persist({ name, email });
  }, []);

  const logout = useCallback(() => persist(null), []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}