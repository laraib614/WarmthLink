import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import {
  extractRolesFromClaims,
  isSafeRequestId,
  isValidInternalRedirect,
  parseJwtPayload,
  pickPrimaryRole,
} from "@/lib/auth";
import { LoginPage } from "@/pages/app/LoginPage";

function encodeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${header}.${body}.signature`;
}

describe("auth utilities & security guards", () => {
  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("extracts only valid Cognito groups and ignores unknown strings", () => {
    const token = encodeFakeJwt({
      sub: "u-1",
      "cognito:groups": ["volunteer", "superadmin", "ADMIN"],
    });
    const payload = parseJwtPayload(token);
    const roles = extractRolesFromClaims(payload);
    expect(roles).toEqual(["volunteer", "admin"]);
    expect(pickPrimaryRole(roles)).toBe("admin");
  });

  it("returns empty roles for unassigned Cognito users until Lead Admin approves", () => {
    const roles = extractRolesFromClaims({ sub: "u-2" });
    expect(roles).toEqual([]);
    expect(pickPrimaryRole(roles)).toBeNull();
  });

  it("blocks open-redirect, backslash, protocol, and malformed ID URL attacks", () => {
    expect(isValidInternalRedirect("/admin")).toBe(true);
    expect(isValidInternalRedirect("/requests/req-demo-001")).toBe(true);
    expect(isValidInternalRedirect("//evil.example.com")).toBe(false);
    expect(isValidInternalRedirect("/\\evil.example.com")).toBe(false);
    expect(isValidInternalRedirect("https://evil.example.com")).toBe(false);
    expect(isValidInternalRedirect("/javascript:alert(1)")).toBe(false);
    expect(isValidInternalRedirect("/unknown-external-path")).toBe(false);
    expect(isSafeRequestId("req-demo-001")).toBe(true);
    expect(isSafeRequestId("../stats")).toBe(false);
    expect(isSafeRequestId("req$bad!id")).toBe(false);
  });

  it("redirects unauthenticated users to /login and blocks unauthorized roles", async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <div>Secret Admin Panel</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    // Unauthenticated user is redirected to LoginPage
    expect(await screen.findByText(/Welcome to WarmthLink/i)).toBeInTheDocument();

    // Sign in as Donor in quick-access mode -> should see restricted notice on /admin
    await user.click(screen.getByRole("button", { name: /Donate Supplies/i }));
    expect(await screen.findByText(/This Section Is Restricted/i)).toBeInTheDocument();
    expect(screen.queryByText(/Secret Admin Panel/i)).not.toBeInTheDocument();
  });
});
