import { apiRequest } from "./client";
import type {
  AuthResponse,
  LoginRequest,
  MeResponse,
  RegisterRequest,
} from "../types/auth";

export function register(payload: RegisterRequest) {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: payload,
  });
}

export function login(payload: LoginRequest) {
  return apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
  });
}

export function getMe(token: string, signal?: AbortSignal) {
  return apiRequest<MeResponse>("/api/auth/me", {
    token,
    signal,
  });
}