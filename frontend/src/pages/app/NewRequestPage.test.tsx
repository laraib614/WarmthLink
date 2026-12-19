import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { resetMockStore } from "@/lib/mockData";
import { NewRequestPage } from "@/pages/app/NewRequestPage";

// Avoid Leaflet DOM layout dependency inside jsdom unit test
vi.mock("@/components/map/LocationPinPicker", () => ({
  LocationPinPicker: () => <div data-testid="mock-pin-picker">Approximate Map Zone</div>,
}));

describe("NewRequestPage (integrated with AidRequestForm)", () => {
  afterEach(() => {
    resetMockStore();
  });

  it("extracts a suggested draft and populates AidRequestForm only after explicit user click", async () => {
    const user = userEvent.setup();
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter initialEntries={["/requests/new"]}>
            <Routes>
              <Route path="/requests/new" element={<NewRequestPage />} />
              <Route path="/requests/:id" element={<div>Request Created View</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    const aiTextarea = screen.getByLabelText(/Tell us what you need in your own words/i);
    fireEvent.change(aiTextarea, {
      target: {
        value:
          "Urgent: freezing tonight and our family needs warm winter coats and thermal blankets.",
      },
    });

    await user.click(screen.getByRole("button", { name: /Fill Form Suggestions/i }));

    expect(await screen.findByText(/Suggested Draft — Please Review/i)).toBeInTheDocument();

    // Form title stays empty until user explicitly clicks "Use These Suggestions in Form"
    const titleInput = document.getElementById("aid-title") as HTMLInputElement;
    expect(titleInput.value).toBe("");

    await user.click(screen.getByRole("button", { name: /Use These Suggestions in Form/i }));
    expect(titleInput.value).toMatch(/Urgent: freezing tonight/i);

    // Fill required neighborhood and private delivery address, then submit
    fireEvent.change(document.getElementById("aid-neighborhood") as HTMLInputElement, {
      target: { value: "Northside District" },
    });
    fireEvent.change(document.getElementById("req-exact-address") as HTMLInputElement, {
      target: { value: "214 Maplewood Ave, Apt 3B" },
    });
    await user.click(screen.getByRole("button", { name: /Submit Aid Request/i }));

    expect(await screen.findByText(/Request Created View/i)).toBeInTheDocument();
  });
});
