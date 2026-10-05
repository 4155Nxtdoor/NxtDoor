import type {
  AuthResponse,
  LoginForm,
  MessageResponse,
  RegisterRequest,
} from "../types/auth";
import { apiRequest } from "./client";

export function login(credentials: LoginForm) {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: credentials,
  });
}

export function register(request: RegisterRequest) {
  return apiRequest<MessageResponse>("/auth/register", {
    method: "POST",
    body: request,
  });
}

export function verifyEmail(token: string) {
  return apiRequest<MessageResponse>(
    `/auth/verify?token=${encodeURIComponent(token)}`,
    { method: "POST" },
  );
}

export function resendVerification(email: string) {
  return apiRequest<MessageResponse>("/auth/resend-verification", {
    method: "POST",
    body: { email },
  });
}
