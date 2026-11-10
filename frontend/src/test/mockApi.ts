import { vi } from "vitest";

/**
 * How the fake backend answers one request:
 * - `{ status, body }` for a JSON response
 * - a `Promise<Response>` (see `deferredResponse`) to hold the request open until the test resolves it
 * - an `Error` to simulate a network failure
 */
export type MockReply =
  { status: number; body?: unknown } | Promise<Response> | Error;

export interface MockRequest {
  /** e.g. "POST /swipes" (no "/api" prefix or query string). */
  route: string;
  body: unknown;
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A response the test resolves later, to check what's shown while a request is in flight. */
export function deferredResponse() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/**
 * Replaces fetch with a fake backend keyed by "METHOD /path", e.g. "GET /discover". Each route
 * answers with its replies in order, then keeps repeating the last one; a request to any other
 * route fails the test. Returns every request made, in order.
 */
export function mockApi(routes: Record<string, MockReply[]>) {
  const requests: MockRequest[] = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const path = new URL(url).pathname.replace(/^\/api/, "");
      const route = `${init.method ?? "GET"} ${path}`;
      requests.push({
        route,
        body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
      });

      const replies = routes[route];
      if (!replies?.length) {
        throw new Error(`Unexpected request: ${route}`);
      }
      const reply = replies.length > 1 ? replies.shift()! : replies[0];
      if (reply instanceof Error) throw reply;
      if (reply instanceof Promise) return reply;
      return jsonResponse(reply.body, reply.status);
    }),
  );

  return requests;
}

/** How many requests were made to `route`. */
export function countRequests(requests: MockRequest[], route: string) {
  return requests.filter((request) => request.route === route).length;
}
