import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  countRequests,
  deferredResponse,
  jsonResponse,
  mockApi,
} from "../test/mockApi";
import { fakeJwt, renderApp } from "../test/renderApp";
import type { Match } from "../types/matches";
import type { Profile } from "../types/profile";

const savedProfile: Profile = {
  id: "profile-1",
  userId: "user-1",
  name: "Sam",
  bio: "Second-year CS student.",
  interests: ["Hiking"],
  photoUrls: ["https://res.cloudinary.com/demo/sam.jpg"],
};

const savedMatches: Match[] = [
  {
    matchId: "match-1",
    matchedAt: "2026-11-09T12:00:00Z",
    profile: {
      ...savedProfile,
      id: "profile-2",
      userId: "user-2",
      name: "Taylor",
    },
  },
];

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

describe("dashboard data states", () => {
  it("shows one loading state instead of false absence while both endpoints are pending", async () => {
    const pendingProfile = deferredResponse();
    const pendingMatches = deferredResponse();
    mockApi({
      "GET /profile": [pendingProfile.promise],
      "GET /matches": [pendingMatches.promise],
    });
    renderApp();

    expect(screen.getByText(/loading your dashboard/i)).toHaveAttribute(
      "role",
      "status",
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(
      screen.queryByRole("link", { name: "Set Up Profile" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your story starts here!" }),
    ).not.toBeInTheDocument();

    await act(async () => pendingProfile.resolve(jsonResponse(savedProfile)));

    expect(
      await screen.findByRole("heading", { name: "Your profile is ready!" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/loading your connections/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/loading your dashboard/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your story starts here!" }),
    ).not.toBeInTheDocument();

    await act(async () => pendingMatches.resolve(jsonResponse([])));

    expect(
      await screen.findByRole("heading", { name: "Your story starts here!" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/loading your connections/i),
    ).not.toBeInTheDocument();
  });

  it("shows the profile still loading when connections finish first", async () => {
    const pendingProfile = deferredResponse();
    mockApi({
      "GET /profile": [pendingProfile.promise],
      "GET /matches": [{ status: 200, body: savedMatches }],
    });
    renderApp();

    expect(
      await screen.findByRole("heading", { name: "You have 1 match!" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/loading your profile/i)).toHaveAttribute(
      "role",
      "status",
    );
    expect(
      screen.queryByText(/loading your dashboard/i),
    ).not.toBeInTheDocument();

    await act(async () => pendingProfile.resolve(jsonResponse(savedProfile)));

    expect(
      await screen.findByRole("heading", { name: "Your profile is ready!" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows a profile request error without hiding healthy connections", async () => {
    mockApi({
      "GET /profile": [
        { status: 503, body: { message: "Profile service is unavailable" } },
      ],
      "GET /matches": [{ status: 200, body: savedMatches }],
    });
    renderApp();

    expect(
      await screen.findByRole("heading", {
        name: "We couldn't load your profile",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Profile service is unavailable",
    );
    expect(screen.getByRole("button", { name: "Retry profile" })).toBeEnabled();
    expect(
      screen.queryByRole("link", { name: "Set Up Profile" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your profile is ready!" }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "You have 1 match!" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See Matches" })).toHaveAttribute(
      "href",
      "/matches",
    );
  });

  it("shows a connections request error without hiding a healthy profile", async () => {
    mockApi({
      "GET /profile": [{ status: 200, body: savedProfile }],
      "GET /matches": [
        {
          status: 503,
          body: { message: "Connections service is unavailable" },
        },
      ],
    });
    renderApp();

    expect(
      await screen.findByRole("heading", {
        name: "We couldn't load your connections",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Connections service is unavailable",
    );
    expect(
      screen.getByRole("button", { name: "Retry connections" }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("heading", { name: "Your story starts here!" }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Your profile is ready!" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit Profile" })).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  it("still offers setup and the empty connections state for legitimate empty data", async () => {
    mockApi({
      "GET /profile": [{ status: 404, body: { message: "Profile not found" } }],
      "GET /matches": [{ status: 200, body: [] }],
    });
    renderApp();

    expect(
      await screen.findByRole("link", { name: "Set Up Profile" }),
    ).toHaveAttribute("href", "/profile");
    expect(
      await screen.findByRole("heading", { name: "Your story starts here!" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /retry/i }),
    ).not.toBeInTheDocument();
  });

  it("retries only the profile request and shows loading until it recovers", async () => {
    const pendingRetry = deferredResponse();
    const requests = mockApi({
      "GET /profile": [
        { status: 503, body: { message: "Please retry your profile" } },
        pendingRetry.promise,
      ],
      "GET /matches": [{ status: 200, body: savedMatches }],
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Retry profile" }),
    );

    expect(await screen.findByText(/loading your profile/i)).toHaveAttribute(
      "role",
      "status",
    );
    expect(
      screen.queryByRole("button", { name: "Retry profile" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "You have 1 match!" }),
    ).toBeInTheDocument();
    expect(countRequests(requests, "GET /profile")).toBe(2);
    expect(countRequests(requests, "GET /matches")).toBe(1);

    await act(async () => pendingRetry.resolve(jsonResponse(savedProfile)));

    expect(
      await screen.findByRole("heading", { name: "Your profile is ready!" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "We couldn't load your profile" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("retries only the connections request and shows loading until it recovers", async () => {
    const pendingRetry = deferredResponse();
    const requests = mockApi({
      "GET /profile": [{ status: 200, body: savedProfile }],
      "GET /matches": [
        { status: 503, body: { message: "Please retry your connections" } },
        pendingRetry.promise,
      ],
    });
    const user = userEvent.setup();
    renderApp();

    await user.click(
      await screen.findByRole("button", { name: "Retry connections" }),
    );

    expect(
      await screen.findByText(/loading your connections/i),
    ).toHaveAttribute("role", "status");
    expect(
      screen.queryByRole("button", { name: "Retry connections" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your profile is ready!" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your story starts here!" }),
    ).not.toBeInTheDocument();
    expect(countRequests(requests, "GET /profile")).toBe(1);
    expect(countRequests(requests, "GET /matches")).toBe(2);

    await act(async () => pendingRetry.resolve(jsonResponse(savedMatches)));

    expect(
      await screen.findByRole("heading", { name: "You have 1 match!" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: "We couldn't load your connections",
      }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the API client's network error instead of an empty connections state", async () => {
    mockApi({
      "GET /profile": [{ status: 200, body: savedProfile }],
      "GET /matches": [new TypeError("Failed to fetch")],
    });
    renderApp();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Can't reach the NxtDoor server. Check that the backend is running.",
      );
    });
    expect(
      screen.queryByRole("heading", { name: "Your story starts here!" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your profile is ready!" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Retry connections" }),
    ).toBeEnabled();
  });
});
