/**
 * Authentication context
 *
 * SSR-safe: localStorage is only accessed on the client (browser).
 * During server-side rendering, all storage calls are no-ops.
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { authApi, tokenStore, type LoginResponse } from "./api";

// ── SSR-safe storage helpers ─────────────────────────────────────────────────
const isBrowser = typeof window !== "undefined" && typeof localStorage !== "undefined";

const safeStorage = {
  get: (key: string): string | null => (isBrowser ? localStorage.getItem(key) : null),
  set: (key: string, value: string): void => {
    if (isBrowser) localStorage.setItem(key, value);
  },
  remove: (key: string): void => {
    if (isBrowser) localStorage.removeItem(key);
  },
};

// ── Types ────────────────────────────────────────────────────────────────────
type AuthUser = LoginResponse["user"] | null;

type AuthContextValue = {
  user: AuthUser;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoggingIn: boolean;
  loginError: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Start with the same value on the server and in the browser. Reading local
  // storage during the first browser render would make SSR hydration differ.
  const [user, setUser] = useState<AuthUser>(null);

  useEffect(() => {
    const stored = safeStorage.get("izere_user");
    if (stored) {
      try {
        setUser(JSON.parse(stored) as AuthUser);
      } catch {
        safeStorage.remove("izere_user");
      }
    }
  }, []);

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const result = await authApi.login(email, password);
      tokenStore.set(result.accessToken);
      safeStorage.set("izere_user", JSON.stringify(result.user));
      setUser(result.user);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Login failed. Please check your credentials.";
      setLoginError(msg);
      throw err;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // clear locally regardless
    }
    tokenStore.clear();
    safeStorage.remove("izere_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null && tokenStore.get() !== null,
        login,
        logout,
        isLoggingIn,
        loginError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
