import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import {
  extractRolesFromClaims,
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

  it("defaults empty Cognito groups to requester", () => {
    expect(extractRolesFromClaims({ sub: "u-2" })).toEqual(["requester"]);
  });

  it("blocks open-redirect URLs in redirect validation", () => {
    expect(isValidInternalRedirect("/admin")).toBe(true);
    expect(isValidInternalRedirect("//evil.example.com")).toBe(false);
    expect(isValidInternalRedirect("https://evil.example.com")).toBe(false);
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
    const continueButtons = screen.getAllByRole("button", { name: /Continue/i });
    await user.click(continueButtons[1]); // 2nd card is "Donate Supplies" (donor)
    expect(await screen.findByText(/This Section Is Restricted/i)).toBeInTheDocument();
    expect(screen.queryByText(/Secret Admin Panel/i)).not.toBeInTheDocument();
  });
});
