import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { setUnauthorizedHandler } from "../api/client";
import type { AuthResponse } from "../types/auth";
import { AuthContext } from "./authContext";

const STORAGE_KEY = "nxtdoor.auth";

/** Reads the `exp` claim (seconds since epoch) from a JWT, or null if it can't be decoded. */
function expiresAt(token: string): number | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

function loadStoredAuth(): AuthResponse | null {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!stored?.token || (expiresAt(stored.token) ?? 0) <= Date.now()) {
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

function saveStoredAuth(auth: AuthResponse | null) {
  try {
    if (auth) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage unavailable (e.g. private mode): the session just won't survive a refresh.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState(loadStoredAuth);
  const queryClient = useQueryClient();

  const signIn = useCallback((next: AuthResponse) => {
    saveStoredAuth(next);
    setAuth(next);
  }, []);

  const signOut = useCallback(() => {
    saveStoredAuth(null);
    setAuth(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(undefined);
  }, [signOut]);

  // Sign out when the JWT expires, rather than waiting for a request to fail.
  useEffect(() => {
    const expiry = auth ? expiresAt(auth.token) : null;
    if (expiry === null) {
      return;
    }
    const timer = setTimeout(signOut, Math.max(expiry - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [auth, signOut]);

  const value = useMemo(
    () => ({
      token: auth?.token ?? null,
      email: auth?.email ?? null,
      isAuthenticated: auth !== null,
      signIn,
      signOut,
    }),
    [auth, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
