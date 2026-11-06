import { focusManager } from "@tanstack/react-query";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Match } from "../types/matches";
import type { Profile } from "../types/profile";
import { fakeJwt, renderApp } from "../test/renderApp";

type Reply = { status: number; body?: unknown };

/**
 * Fakes the backend by "METHOD /path" (query strings ignored). Each route answers with its
 * replies in order and keeps repeating the last one. Returns the list of requests made.
 */
function mockApi(routes: Record<string, Reply[]>) {
  const requests: { route: string; body: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const path = new URL(url).pathname.replace(/^\/api/, "");
      const route = `${init.method ?? "GET"} ${path}`;
      requests.push({
        route,
        body: init.body ? JSON.parse(init.body as string) : undefined,
      });
      const replies = routes[route];
      if (!replies) {
        throw new Error(`Unexpected request: ${route}`);
      }
      const { status, body } =
        replies.length > 1 ? replies.shift()! : replies[0];
      return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return requests;
}

function profile(name: string, overrides: Partial<Profile> = {}): Profile {
  return {
    id: `profile-${name}`,
    userId: `user-${name}`,
    name,
    bio: `${name}'s bio`,
    interests: ["Hiking", "Music"],
    photoUrls: [`https://img/${name}-0.jpg`, `https://img/${name}-1.jpg`],
    ...overrides,
  };
}

function match(name: string): Match {
  return {
    matchId: `match-${name}`,
    matchedAt: "2026-11-01T12:00:00Z",
    profile: profile(name),
  };
}

beforeEach(() => {
  localStorage.setItem(
    "nxtdoor.auth",
    JSON.stringify({ token: fakeJwt(), email: "student@charlotte.edu" }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("discover page", () => {
  it("shows the next student with the shared profile card", async () => {
    mockApi({ "GET /discover": [{ status: 200, body: profile("Maria") }] });
    renderApp("/discover");

    expect(
      await screen.findByRole("heading", { name: "Maria" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Maria's bio")).toBeInTheDocument();
    expect(screen.getByText("Hiking")).toBeInTheDocument();
    expect(screen.getByAltText("Maria's main profile photo")).toHaveAttribute(
      "src",
      "https://img/Maria-0.jpg",
    );
    expect(screen.getByAltText("Maria's profile photo 2")).toBeInTheDocument();
  });

  it("likes the student on screen and then shows the next one", async () => {
    const requests = mockApi({
      "GET /discover": [
        { status: 200, body: profile("Maria") },
        { status: 200, body: profile("Alex") },
      ],
      "POST /swipes": [{ status: 201, body: { matched: false, match: null } }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));

    expect(
      await screen.findByRole("heading", { name: "Alex" }),
    ).toBeInTheDocument();
    expect(requests.find((r) => r.route === "POST /swipes")?.body).toEqual({
      targetUserId: "user-Maria",
      liked: true,
    });
  });

  it("sends a pass as liked: false", async () => {
    const requests = mockApi({
      "GET /discover": [
        { status: 200, body: profile("Maria") },
        { status: 204 },
      ],
      "POST /swipes": [{ status: 201, body: { matched: false, match: null } }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Pass" }));

    expect(
      await screen.findByRole("heading", { name: "You're all caught up!" }),
    ).toBeInTheDocument();
    expect(requests.find((r) => r.route === "POST /swipes")?.body).toEqual({
      targetUserId: "user-Maria",
      liked: false,
    });
  });

  it("moves on normally when a like completes a match", async () => {
    mockApi({
      "GET /discover": [
        { status: 200, body: profile("Chris") },
        { status: 200, body: profile("Jordan") },
      ],
      "POST /swipes": [
        { status: 201, body: { matched: true, match: match("Chris") } },
      ],
      "GET /matches": [{ status: 200, body: [match("Chris")] }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));

    expect(
      await screen.findByRole("heading", { name: "Jordan" }),
    ).toBeInTheDocument();
  });

  it("keeps the same student when the tab regains focus", async () => {
    const requests = mockApi({
      "GET /discover": [
        { status: 200, body: profile("Maria") },
        { status: 200, body: profile("Alex") },
      ],
    });
    renderApp("/discover");
    await screen.findByRole("heading", { name: "Maria" });

    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
      // Give any refetch time to start and finish.
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    focusManager.setFocused(undefined);

    expect(screen.getByRole("heading", { name: "Maria" })).toBeInTheDocument();
    expect(requests.filter((r) => r.route === "GET /discover")).toHaveLength(1);
  });

  it("says when there's nobody left to discover", async () => {
    mockApi({ "GET /discover": [{ status: 204 }] });
    renderApp("/discover");

    expect(
      await screen.findByRole("heading", { name: "You're all caught up!" }),
    ).toBeInTheDocument();
  });

  it("sends users without a complete profile to set one up", async () => {
    mockApi({
      "GET /discover": [
        {
          status: 403,
          body: {
            message: "Add at least one photo to your profile before swiping",
          },
        },
      ],
    });
    renderApp("/discover");

    expect(
      await screen.findByRole("heading", { name: "Finish your profile first" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Add at least one photo to your profile before swiping"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Set Up Profile" }),
    ).toHaveAttribute("href", "/profile");
    expect(
      screen.queryByRole("button", { name: "Try Again" }),
    ).not.toBeInTheDocument();
  });

  it("offers a retry for other errors", async () => {
    mockApi({
      "GET /discover": [
        { status: 500, body: { message: "Something went wrong" } },
        { status: 200, body: profile("Maria") },
      ],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Try Again" }));

    expect(
      await screen.findByRole("heading", { name: "Maria" }),
    ).toBeInTheDocument();
  });

  it("keeps the student on screen and explains a failed swipe", async () => {
    mockApi({
      "GET /discover": [{ status: 200, body: profile("Maria") }],
      "POST /swipes": [
        {
          status: 409,
          body: { message: "You've already swiped on this profile" },
        },
      ],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));

    expect(
      await screen.findByText("You've already swiped on this profile"),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Maria" })).toBeInTheDocument();
  });
});

describe("match counts", () => {
  it("matches page reports how many matches the user has", async () => {
    mockApi({
      "GET /matches": [{ status: 200, body: [match("Alex"), match("Maria")] }],
    });
    renderApp("/matches");

    expect(
      await screen.findByRole("heading", { name: "You have 2 matches!" }),
    ).toBeInTheDocument();
  });

  it("matches page shows the empty state with no matches", async () => {
    mockApi({ "GET /matches": [{ status: 200, body: [] }] });
    renderApp("/matches");

    expect(
      await screen.findByRole("heading", {
        name: "Your matches will show up here!",
      }),
    ).toBeInTheDocument();
  });

  it("home page counts connections and links to matches", async () => {
    mockApi({
      "GET /profile": [{ status: 200, body: profile("Jane") }],
      "GET /matches": [{ status: 200, body: [match("Alex")] }],
    });
    renderApp("/");

    const heading = await screen.findByRole("heading", {
      name: "You have 1 match!",
    });
    const card = heading.closest("section")!;
    expect(
      within(card).getByRole("link", { name: "See Matches" }),
    ).toHaveAttribute("href", "/matches");
  });
});
