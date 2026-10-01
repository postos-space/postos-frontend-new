import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios"

import type { ApiErrorBody } from "./types"

/**
 * Base URL of the PostOS API. Auth is cookie based (`postos_at` / `postos_rt`,
 * httpOnly, set by the API), so every request goes out with credentials.
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
})

/* ---------------------------------- CSRF ----------------------------------- */

// Returned by login / signup / refresh / me; required on every state-changing request.
let csrfToken: string | null = null

export function setCsrfToken(token: string | null) {
  csrfToken = token
}

const UNSAFE = new Set(["post", "put", "patch", "delete"])

api.interceptors.request.use((config) => {
  if (csrfToken && UNSAFE.has((config.method ?? "get").toLowerCase())) {
    config.headers.set("x-csrf-token", csrfToken)
  }
  return config
})

/* --------------------------------- Errors ---------------------------------- */

export class ApiError extends Error {
  status: number
  code: string
  details: ApiErrorBody["details"]

  constructor(status: number, code: string, message: string, details?: ApiErrorBody["details"]) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
    this.details = details
  }
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof AxiosError) {
    const body = error.response?.data as Partial<ApiErrorBody> | undefined
    if (error.response) {
      return new ApiError(
        error.response.status,
        body?.code ?? "UNKNOWN",
        body?.message ?? error.message,
        body?.details,
      )
    }
    return new ApiError(0, "NETWORK_ERROR", "Can’t reach the PostOS API. Check that it’s running.")
  }
  return new ApiError(0, "UNKNOWN", error instanceof Error ? error.message : "Something went wrong")
}

/**
 * Whether trying again could help. Client errors (not found, validation,
 * permissions…) won't fix themselves; timeouts and rate limits might.
 */
export function canRetry(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true
  return !(error.status >= 400 && error.status < 500) || error.status === 408 || error.status === 429
}

/** A readable message for toasts and inline errors. */
export function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ApiError) return error.details?.[0]?.message ?? error.message
  if (error instanceof Error) return error.message
  return fallback
}

/* --------------------------- Session refresh (401) -------------------------- */

const NO_REFRESH = ["/auth/login", "/auth/signup", "/auth/refresh", "/auth/logout"]
type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

// One refresh at a time: concurrent 401s wait for the same rotation.
let refreshing: Promise<void> | null = null

function refreshSession() {
  refreshing ??= api
    .post<{ csrfToken: string }>("/auth/refresh")
    .then(({ data }) => setCsrfToken(data.csrfToken))
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401 && error.config) {
      const config = error.config as RetriableConfig
      const skip = NO_REFRESH.some((path) => config.url?.startsWith(path))
      if (!skip && !config._retried) {
        config._retried = true
        try {
          await refreshSession()
          return api(config)
        } catch {
          setCsrfToken(null)
        }
      }
    }
    throw toApiError(error)
  },
)

/* --------------------------------- Helpers --------------------------------- */

export async function get<T>(url: string, config?: AxiosRequestConfig) {
  return (await api.get<T>(url, config)).data
}

export async function post<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
  return (await api.post<T>(url, body, config)).data
}

export async function put<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
  return (await api.put<T>(url, body, config)).data
}

export async function patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
  return (await api.patch<T>(url, body, config)).data
}

export async function del<T = void>(url: string, config?: AxiosRequestConfig) {
  return (await api.delete<T>(url, config)).data
}
