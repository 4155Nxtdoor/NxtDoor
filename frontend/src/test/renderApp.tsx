import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../App";
import { AuthProvider } from "../context/AuthProvider";

/** Renders the whole app at `path` with the same providers as main.tsx. */
export function renderApp(path = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Replaces fetch with a mock that answers each call with the next response. */
export function mockFetch(...responses: { status: number; body?: unknown }[]) {
  const fetchMock = vi.fn();
  for (const { status, body } of responses) {
    fetchMock.mockResolvedValueOnce(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    );
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** A syntactically valid JWT whose `exp` is `secondsFromNow` in the future. */
export function fakeJwt(secondsFromNow = 3600) {
  const payload = btoa(
    JSON.stringify({
      sub: "student@charlotte.edu",
      exp: Math.floor(Date.now() / 1000) + secondsFromNow,
    }),
  );
  return `header.${payload}.signature`;
}
