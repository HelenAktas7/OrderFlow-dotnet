import type { ProblemDetails } from "../types/common";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5065"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

function extractErrorMessage(problem: ProblemDetails, status: number): string {
  if (problem.errors) {
    const firstMessages = Object.values(problem.errors).flat();
    if (firstMessages.length > 0) {
      return firstMessages.join(" ");
    }
  }

  if (problem.detail) {
    return problem.detail;
  }

  if (problem.title) {
    return problem.title;
  }

  return `Sunucu ${status} koduyla yanıt verdi.`;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = "GET", body, token, headers = {}, signal } = options;

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (!response.ok) {
    let problem: ProblemDetails = {};

    try {
      problem = (await response.json()) as ProblemDetails;
    } catch {
      // Sunucu JSON olmayan bir hata gövdesi döndürdüyse status koduna düşeriz.
    }

    throw new ApiError(
      extractErrorMessage(problem, response.status),
      response.status,
      problem.errors,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
