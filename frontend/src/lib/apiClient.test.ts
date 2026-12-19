import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiRequest,
  setAccessTokenProvider,
  setDevAuthHeadersProvider,
} from "@/lib/apiClient";
import { isAllowedApiOrigin, resolveEnvConfig } from "@/lib/env";

describe("env configuration", () => {
  it("allows HTTPS origins in production", () => {
    expect(isAllowedApiOrigin("https://api.warmthlink.org", true)).toBe(true);
  });

  it("rejects non-HTTPS origins in production", () => {
    expect(isAllowedApiOrigin("http://api.warmthlink.org", true)).toBe(false);
    expect(isAllowedApiOrigin("http://localhost:8000", true)).toBe(false);
  });

  it("allows localhost HTTP in development", () => {
    expect(isAllowedApiOrigin("http://localhost:8000", false)).toBe(true);
  });

  it("throws when production API URL is insecure HTTP", () => {
    expect(() =>
      resolveEnvConfig({
        PROD: true,
        DEV: false,
        VITE_API_BASE_URL: "http://insecure.example.com",
      })
    ).toThrow(/HTTPS is required/i);
  });
});

describe("apiRequest", () => {
  beforeEach(() => {
    setAccessTokenProvider(null);
    setDevAuthHeadersProvider(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setAccessTokenProvider(null);
    setDevAuthHeadersProvider(null);
  });

  it("rejects absolute URLs to prevent leaking Bearer tokens to third-party origins", async () => {
    setAccessTokenProvider(() => "secret-jwt");
    await expect(
      apiRequest("https://evil.example.com/steal", {
        baseUrlOverride: "https://api.warmthlink.org",
      })
    ).rejects.toMatchObject({ code: "INVALID_PATH" });
  });

  it("attaches Bearer token and encodes query parameters cleanly", async () => {
    setAccessTokenProvider(() => "jwt-token-123");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    const data = await apiRequest<{ status: string }>("/api/requests", {
      baseUrlOverride: "https://api.warmthlink.org",
      query: { category: "food", search: "winter coat", empty: "" },
    });

    expect(data).toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe(
      "https://api.warmthlink.org/api/requests?category=food&search=winter+coat"
    );
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer jwt-token-123"
    );
  });

  it("throws 401 ApiError when requireAuth is true and no token exists", async () => {
    await expect(
      apiRequest("/api/requests", {
        method: "POST",
        requireAuth: true,
        baseUrlOverride: "https://api.warmthlink.org",
      })
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("sanitizes 500 server errors without exposing internal details", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ detail: "" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      })
    );

    await expect(
      apiRequest("/api/health", { baseUrlOverride: "https://api.warmthlink.org" })
    ).rejects.toMatchObject({
      status: 500,
      message: "Service is temporarily unavailable. Please try again shortly.",
    });
  });

  it("attaches local dev auth headers when no JWT token exists in dev mode", async () => {
    setDevAuthHeadersProvider(() => ({
      "X-Dev-User-Id": "dev-admin-001",
      "X-Dev-User-Groups": "admin",
    }));
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "req-003" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    await apiRequest("/api/requests/req-003/authorized", {
      requireAuth: true,
      baseUrlOverride: "http://localhost:8000",
    });

    const [, init] = fetchMock.mock.calls[0];
    const hdrs = init?.headers as Record<string, string>;
    expect(hdrs["X-Dev-User-Id"]).toBe("dev-admin-001");
    expect(hdrs["X-Dev-User-Groups"]).toBe("admin");
  });
});
