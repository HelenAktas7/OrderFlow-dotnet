import { createContext, useContext } from "react";
import type {
  AuthUser,
  LoginRequest,
  RegisterRequest,
} from "../types/auth";

export type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isCheckingSession: boolean;
  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth sadece AuthProvider içinde kullanılabilir.");
  }

  return context;
}