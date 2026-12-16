import { useEffect, useState, type ReactNode } from "react";
import * as authApi from "../api/auth";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from "../types/auth";
import { AuthContext } from "./auth-context";

const STORAGE_KEY = "orderflow_auth_session";

function loadStoredSession(): AuthResponse | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<AuthResponse>;
    if (!parsed.accessToken || !parsed.userId || !parsed.email || !parsed.role) {
      return null;
    }

    return {
      userId: parsed.userId,
      email: parsed.email,
      fullName: parsed.fullName ?? parsed.email,
      role: parsed.role,
      accessToken: parsed.accessToken,
    };
  } catch {
    return null;
  }
}

function saveSession(session: AuthResponse) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthResponse | null>(loadStoredSession);
  const [initialToken] = useState<string | null>(
    () => session?.accessToken ?? null,
  );
  const [isCheckingSession, setIsCheckingSession] = useState<boolean>(
    () => initialToken !== null,
  );

  useEffect(() => {
    if (!initialToken) {
      return;
    }

    const controller = new AbortController();

    async function verifySession() {
      try {
        const me = await authApi.getMe(initialToken!, controller.signal);

        setSession((current) => {
          if (!current) {
            return null;
          }

          const updated: AuthResponse = {
            ...current,
            userId: me.userId,
            email: me.email,
            role: me.role,
          };
          saveSession(updated);
          return updated;
        });
      } catch {
        if (!controller.signal.aborted) {
          clearSession();
          setSession(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingSession(false);
        }
      }
    }

    void verifySession();

    return () => controller.abort();
  }, [initialToken]);

  async function login(payload: LoginRequest) {
    const response = await authApi.login(payload);
    saveSession(response);
    setSession(response);
  }

  async function register(payload: RegisterRequest) {
    const response = await authApi.register(payload);
    saveSession(response);
    setSession(response);
  }

  function logout() {
    clearSession();
    setSession(null);
  }

  const user = session
    ? {
        userId: session.userId,
        email: session.email,
        fullName: session.fullName,
        role: session.role,
      }
    : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        token: session?.accessToken ?? null,
        isCheckingSession,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}