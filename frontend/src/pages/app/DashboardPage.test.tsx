import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider } from "@/context/AuthContext";
import { DashboardPage } from "@/pages/app/DashboardPage";

describe("DashboardPage & workspace navigation", () => {
  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("replaces public header buttons with volunteer workspace links and restores public header on sign out", async () => {
    window.sessionStorage.setItem("warmthlink_dev_demo_role", "volunteer");
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter initialEntries={["/dashboard"]}>
            <AppShell>
              <Routes>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/" element={<div>Public Home Page</div>} />
              </Routes>
            </AppShell>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/Open My Deliveries/i)).toBeInTheDocument();

    const workspaceNav = screen.getByRole("navigation", { name: /Workspace navigation/i });
    expect(within(workspaceNav).getByRole("link", { name: /^Dashboard$/i })).toBeInTheDocument();
    expect(within(workspaceNav).getByRole("link", { name: /^My Deliveries$/i })).toBeInTheDocument();
    expect(within(workspaceNav).queryByRole("link", { name: /^Home$/i })).not.toBeInTheDocument();
    expect(within(workspaceNav).queryByRole("link", { name: /^How It Works$/i })).not.toBeInTheDocument();
    expect(within(workspaceNav).queryByRole("link", { name: /Coordinator Desk/i })).not.toBeInTheDocument();

    // Signing out returns to Home and restores public header navigation
    fireEvent.click(screen.getByRole("button", { name: /Sign Out/i }));
    expect(await screen.findByText("Public Home Page")).toBeInTheDocument();
    const publicNav = screen.getByRole("navigation", { name: /Main navigation/i });
    expect(within(publicNav).getByRole("link", { name: /^Home$/i })).toBeInTheDocument();
    expect(within(publicNav).getByRole("link", { name: /^Community Needs$/i })).toBeInTheDocument();
    expect(within(publicNav).getByRole("link", { name: /^How It Works$/i })).toBeInTheDocument();
  });

  it("shows coordinator desk shortcut for admin users", async () => {
    window.sessionStorage.setItem("warmthlink_dev_demo_role", "admin");
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter initialEntries={["/dashboard"]}>
            <AppShell>
              <DashboardPage />
            </AppShell>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/Open Coordinator Desk/i)).toBeInTheDocument();
    const workspaceNav = screen.getByRole("navigation", { name: /Workspace navigation/i });
    expect(within(workspaceNav).getByRole("link", { name: /^Coordinator Desk$/i })).toBeInTheDocument();
  });
});
