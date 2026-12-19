import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { resetMockStore } from "@/lib/mockData";
import { AdminTriagePage } from "@/pages/app/AdminTriagePage";

vi.mock("@/components/shared/CategorySummaryChart", () => ({
  CategorySummaryChart: () => <div data-testid="category-summary-chart">Category Chart</div>,
}));

describe("AdminTriagePage (Coordinator Desk)", () => {
  afterEach(() => {
    window.sessionStorage.clear();
    resetMockStore();
  });

  it("filters by queue tab, approves pending request, and assigns a verified volunteer", async () => {
    window.sessionStorage.setItem("warmthlink_dev_demo_role", "admin");
    const user = userEvent.setup();
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter>
            <AdminTriagePage />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(await screen.findByTestId("category-summary-chart")).toBeInTheDocument();
    expect(
      await screen.findByText(/Weekly pantry essentials and infant formula/i)
    ).toBeInTheDocument();

    // Switch to Needs Review tab -> shows only pending request
    await user.click(screen.getByRole("tab", { name: /Needs Review/i }));
    expect(
      screen.getByText(/Weekly pantry essentials and infant formula/i)
    ).toBeInTheDocument();

    // Approve pending req-002
    await user.click(screen.getByRole("button", { name: /Approve & Verify/i }));
    expect(
      await screen.findByText(/Verified "Weekly pantry essentials and infant formula"/i)
    ).toBeInTheDocument();

    // Switch to Ready to Assign tab and assign Amina Patel (default verified volunteer)
    await user.click(screen.getByRole("tab", { name: /Ready to Assign/i }));
    const assignButtons = screen.getAllByRole("button", { name: /^Assign$/i });
    await user.click(assignButtons[0]);

    expect(await screen.findByText(/Assigned Amina Patel/i)).toBeInTheDocument();
  });
});
