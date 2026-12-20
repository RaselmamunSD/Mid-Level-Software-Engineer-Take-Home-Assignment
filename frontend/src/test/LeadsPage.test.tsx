import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { leadsApi } from "../api/endpoints";
import { ToastProvider } from "../context/ToastContext";
import { LeadsPage } from "../pages/LeadsPage";

function renderLeadsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter>
          <LeadsPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe("LeadsPage states", () => {
  it("renders empty state when no leads exist", async () => {
    vi.spyOn(leadsApi, "list").mockResolvedValueOnce({
      count: 0,
      next: null,
      previous: null,
      results: [],
    });

    renderLeadsPage();
    expect(await screen.findByText(/no matching leads found/i)).toBeInTheDocument();
  });

  it("renders error banner when API request fails", async () => {
    vi.spyOn(leadsApi, "list").mockRejectedValueOnce(new Error("Network failure"));

    renderLeadsPage();
    expect(await screen.findByText(/failed to load leads/i)).toBeInTheDocument();
  });
});
