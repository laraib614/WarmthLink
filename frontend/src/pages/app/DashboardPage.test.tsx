import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider } from "@/context/AuthContext";
import { DashboardPage } from "@/pages/app/DashboardPage";

describe("DashboardPage & workspace navigation", () => {
  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("shows tailored volunteer delivery shortcuts and workspace sub-bar", async () => {
    window.sessionStorage.setItem("warmthlink_dev_demo_role", "volunteer");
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

    expect(await screen.findByText(/Open My Deliveries/i)).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /Workspace navigation/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Coordinator Desk/i })).not.toBeInTheDocument();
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
    expect(screen.getByRole("link", { name: /^Coordinator Desk$/i })).toBeInTheDocument();
  });
});
