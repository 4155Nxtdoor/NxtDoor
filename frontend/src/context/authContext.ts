import { createContext } from "react";
import type { AuthResponse } from "../types/auth";

export interface AuthState {
  token: string | null;
  email: string | null;
  isAuthenticated: boolean;
  signIn: (auth: AuthResponse) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);
