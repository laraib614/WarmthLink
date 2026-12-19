import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { resetMockStore } from "@/lib/mockData";
import { RequestDetailPage } from "@/pages/app/RequestDetailPage";

vi.mock("@/components/map/PrivacyAreaMap", () => ({
  PrivacyAreaMap: () => <div data-testid="mock-privacy-map">Approximate Area Map</div>,
}));

describe("RequestDetailPage privacy & delivery controls", () => {
  afterEach(() => {
    window.sessionStorage.clear();
    resetMockStore();
  });

  it("hides exact delivery address from donors", async () => {
    window.sessionStorage.setItem("warmthlink_dev_demo_role", "donor");
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter initialEntries={["/requests/req-003"]}>
            <Routes>
              <Route path="/requests/:id" element={<RequestDetailPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(
      await screen.findByText(/Portable space heater & thermal socks/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Home Address Kept Private/i)).toBeInTheDocument();
    expect(screen.queryByText(/409 Oakwood Crest/i)).not.toBeInTheDocument();
  });

  it("allows assigned volunteer to explicitly reveal exact address and mark delivered", async () => {
    window.sessionStorage.setItem("warmthlink_dev_demo_role", "volunteer");
    const user = userEvent.setup();
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter initialEntries={["/requests/req-003"]}>
            <Routes>
              <Route path="/requests/:id" element={<RequestDetailPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(
      await screen.findByRole("heading", { name: /Private Delivery Address/i })
    ).toBeInTheDocument();
    // Exact address stays masked until explicit click
    expect(screen.queryByText(/409 Oakwood Crest/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Reveal Private Delivery Address/i }));
    expect(await screen.findByText(/409 Oakwood Crest/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Mark as Delivered/i }));
    expect(await screen.findByText(/Delivery recorded as completed/i)).toBeInTheDocument();
  });
});
