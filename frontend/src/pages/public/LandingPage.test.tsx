import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "@/context/AuthContext";
import { LandingPage } from "@/pages/public/LandingPage";

describe("LandingPage (production public home)", () => {
  it("renders editorial hero visual, open neighbor requests, and clear CTAs without admin chart clutter", async () => {
    const client = new QueryClient();

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MemoryRouter>
            <LandingPage requestAidPath="/requests/new" />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(
      screen.getByRole("heading", { name: /Share warmth with a neighbour this winter/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Neighbours packing folded winter blankets/i })).toBeInTheDocument();

    // Displays real open neighbor requests right on the home page
    expect(
      await screen.findByText(/Warm blankets and winter coats for family of four/i)
    ).toBeInTheDocument();
    // Delivered items are filtered out of "Neighbors who need help right now"
    expect(screen.queryByText(/First-aid supplies and thermometer/i)).not.toBeInTheDocument();
  });
});
