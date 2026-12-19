import { envConfig } from "@/lib/env";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type AccessTokenProvider = () => Promise<string | null> | string | null;
export type DevAuthHeadersProvider = () => Record<string, string> | null;

let tokenProvider: AccessTokenProvider | null = null;
let devAuthHeadersProvider: DevAuthHeadersProvider | null = null;

export function setAccessTokenProvider(provider: AccessTokenProvider | null): void {
  tokenProvider = provider;
}

/**
 * Registers local development auth headers (X-Dev-User-Id / X-Dev-User-Groups)
 * strictly for ENV=local backend testing when Cognito is not configured.
 * Ignored outside development or whenever Cognito is active.
 */
export function setDevAuthHeadersProvider(provider: DevAuthHeadersProvider | null): void {
  devAuthHeadersProvider = provider;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  timeoutMs?: number;
  requireAuth?: boolean;
  signal?: AbortSignal;
  baseUrlOverride?: string;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: ApiRequestOptions["query"]
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${baseUrl}${cleanPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function getSafeErrorMessage(status: number, serverDetail?: unknown): string {
  if (typeof serverDetail === "string" && serverDetail.trim().length > 0 && serverDetail.length <= 200) {
    return serverDetail.trim();
  }
  switch (status) {
    case 400:
      return "Please check the submitted information and try again.";
    case 401:
      return "Your session has expired or you are not signed in.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested resource could not be found.";
    case 429:
      return "Too many requests. Please wait a moment before trying again.";
    default:
      return status >= 500
        ? "Service is temporarily unavailable. Please try again shortly."
        : "Request could not be completed.";
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    timeoutMs = 15_000,
    requireAuth = false,
    signal,
    baseUrlOverride,
  } = options;

  const baseUrl = (baseUrlOverride ?? envConfig.apiBaseUrl).replace(/\/+$/, "");
  if (!baseUrl) {
    throw new ApiError("API endpoint is not configured.", 0, "CONFIG_ERROR");
  }

  // Prevent accidentally sending auth tokens to external URLs passed into path
  if (/^https?:\/\//i.test(path)) {
    throw new ApiError(
      "apiRequest only accepts relative API paths.",
      0,
      "INVALID_PATH"
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let hasAuthIdentity = false;

  if (tokenProvider) {
    const token = await tokenProvider();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      hasAuthIdentity = true;
    }
  }

  if (
    !hasAuthIdentity &&
    envConfig.isDev &&
    !envConfig.isCognitoConfigured &&
    devAuthHeadersProvider
  ) {
    const devHeaders = devAuthHeadersProvider();
    if (devHeaders && devHeaders["X-Dev-User-Id"]) {
      headers["X-Dev-User-Id"] = devHeaders["X-Dev-User-Id"];
      if (devHeaders["X-Dev-User-Groups"]) {
        headers["X-Dev-User-Groups"] = devHeaders["X-Dev-User-Groups"];
      }
      hasAuthIdentity = true;
    }
  }

  if (!hasAuthIdentity && requireAuth) {
    throw new ApiError("Authentication is required for this action.", 401, "UNAUTHENTICATED");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    const response = await fetch(buildUrl(baseUrl, path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      const detail =
        payload && typeof payload === "object" && "detail" in payload
          ? (payload as { detail?: unknown }).detail
          : undefined;
      throw new ApiError(
        getSafeErrorMessage(response.status, detail),
        response.status,
        `HTTP_${response.status}`
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 408, "TIMEOUT");
    }
    throw new ApiError(
      "Network error while contacting WarmthLink services.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}
