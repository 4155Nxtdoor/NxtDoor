import { focusManager } from "@tanstack/react-query";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Match } from "../types/matches";
import type { Profile } from "../types/profile";
import { fakeJwt, renderApp } from "../test/renderApp";
import { mockApi } from "../test/mockApi";

// Confetti draws on a <canvas>, which jsdom doesn't implement.
vi.mock("react-confetti", () => ({ default: () => null }));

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

  it("celebrates a like that completes a match", async () => {
    mockApi({
      "GET /discover": [
        { status: 200, body: profile("Chris") },
        { status: 200, body: profile("Jordan") },
      ],
      "POST /swipes": [
        { status: 201, body: { matched: true, match: match("Chris") } },
      ],
      "GET /profile": [{ status: 200, body: profile("Jane") }],
      "GET /matches": [{ status: 200, body: [match("Chris")] }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));

    const dialog = await screen.findByRole("dialog", {
      name: "🎉 It's a Match! 🎉",
    });
    expect(
      within(dialog).getByText("You and Chris liked each other!"),
    ).toBeInTheDocument();
    expect(within(dialog).getByAltText("Jane's profile photo")).toHaveAttribute(
      "src",
      "https://img/Jane-0.jpg",
    );
    expect(
      within(dialog).getByAltText("Chris's profile photo"),
    ).toHaveAttribute("src", "https://img/Chris-0.jpg");
    expect(
      within(dialog).getByRole("button", { name: "Keep Discovering" }),
    ).toHaveFocus();

    await user.click(
      within(dialog).getByRole("button", { name: "Keep Discovering" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Jordan" })).toBeInTheDocument();
  });

  it("closes the match screen with Escape", async () => {
    mockApi({
      "GET /discover": [
        { status: 200, body: profile("Chris") },
        { status: 204 },
      ],
      "POST /swipes": [
        { status: 201, body: { matched: true, match: match("Chris") } },
      ],
      "GET /profile": [{ status: 200, body: profile("Jane") }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("links from the match screen to the matches page", async () => {
    mockApi({
      "GET /discover": [
        { status: 200, body: profile("Chris") },
        { status: 204 },
      ],
      "POST /swipes": [
        { status: 201, body: { matched: true, match: match("Chris") } },
      ],
      "GET /profile": [{ status: 200, body: profile("Jane") }],
      "GET /matches": [{ status: 200, body: [match("Chris")] }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));
    await user.click(
      await screen.findByRole("link", { name: "See Your Matches" }),
    );

    expect(
      await screen.findByRole("heading", { name: "You have 1 match!" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("doesn't celebrate a like that isn't a match yet", async () => {
    mockApi({
      "GET /discover": [
        { status: 200, body: profile("Maria") },
        { status: 200, body: profile("Alex") },
      ],
      "POST /swipes": [{ status: 201, body: { matched: false, match: null } }],
      "GET /profile": [{ status: 200, body: profile("Jane") }],
    });
    const user = userEvent.setup();
    renderApp("/discover");

    await user.click(await screen.findByRole("button", { name: "Like 💚" }));

    expect(
      await screen.findByRole("heading", { name: "Alex" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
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
