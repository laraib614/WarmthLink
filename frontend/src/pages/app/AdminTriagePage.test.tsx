import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { resetMockStore } from "@/lib/mockData";
import { AdminTriagePage } from "@/pages/app/AdminTriagePage";

vi.mock("@/components/shared/CategorySummaryChart", () => ({
  CategorySummaryChart: () => <div data-testid="category-summary-chart">Category Chart</div>,
}));

describe("AdminTriagePage (integrated with shared chart & badges)", () => {
  afterEach(() => {
    window.sessionStorage.clear();
    resetMockStore();
  });

  it("renders summary chart and allows admin to verify and assign a volunteer", async () => {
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

    // Verify pending req-002
    await user.click(screen.getByRole("button", { name: /Verify Request/i }));
    expect(
      await screen.findByText(/Verified "Weekly pantry essentials and infant formula"/i)
    ).toBeInTheDocument();

    // Assign volunteer to req-001
    const volunteerInput = document.getElementById("assign-req-001") as HTMLInputElement;
    fireEvent.change(volunteerInput, { target: { value: "dev-volunteer-001" } });

    const assignButtons = screen.getAllByRole("button", { name: /^Assign$/i });
    await user.click(assignButtons[0]);

    expect(
      await screen.findByText(/Assigned volunteer "dev-volunteer-001"/i)
    ).toBeInTheDocument();
  });
});
