import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countRequests, mockApi } from "../test/mockApi";
import { fakeJwt, renderApp } from "../test/renderApp";
import type { Match } from "../types/matches";
import type { Message } from "../types/messages";
import type { Profile } from "../types/profile";

function profile(name: string): Profile {
  return {
    id: `profile-${name}`,
    userId: `user-${name}`,
    name,
    bio: null,
    interests: ["Hiking", "Music"],
    photoUrls: [`https://img/${name}.jpg`],
  };
}

function match(name: string, matchedAt = "2026-11-01T12:00:00Z"): Match {
  return { matchId: `match-${name}`, matchedAt, profile: profile(name) };
}

let nextId = 0;
function message(body: string, mine: boolean): Message {
  nextId += 1;
  return {
    id: `message-${nextId}`,
    matchId: "match-Maria",
    senderId: mine ? "user-me" : "user-Maria",
    body,
    sentAt: `2026-11-01T12:0${nextId % 10}:00Z`,
    mine,
  };
}

const CHAT = "GET /matches/match-Maria/messages";
const SEND = "POST /matches/match-Maria/messages";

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

describe("matches list", () => {
  it("lists matches newest first, each linking to its chat", async () => {
    mockApi({
      "GET /matches": [
        {
          status: 200,
          body: [
            match("Alex", "2026-11-03T12:00:00Z"),
            match("Maria", "2026-11-01T12:00:00Z"),
          ],
        },
      ],
    });
    renderApp("/matches");

    const list = await screen.findByRole("list", { name: "Your matches" });
    const links = within(list).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringContaining("Alex"),
      expect.stringContaining("Maria"),
    ]);
    expect(links[1]).toHaveAttribute("href", "/matches/match-Maria");
    expect(links[1]).toHaveTextContent("Hiking, Music");
  });

  it("points users with no matches to Discover", async () => {
    mockApi({ "GET /matches": [{ status: 200, body: [] }] });
    renderApp("/matches");

    expect(
      await screen.findByRole("heading", {
        name: "Your matches will show up here!",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Start Discovering" }),
    ).toHaveAttribute("href", "/discover");
  });

  it("opens a conversation from the list", async () => {
    mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [{ status: 200, body: [message("Hey!", false)] }],
    });
    const user = userEvent.setup();
    renderApp("/matches");

    await user.click(await screen.findByRole("link", { name: /Maria/ }));

    expect(
      await screen.findByRole("heading", { name: "Maria" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Hey!")).toBeInTheDocument();
  });
});

describe("chat", () => {
  it("shows the conversation oldest first, with each side's messages", async () => {
    mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [
        {
          status: 200,
          body: [
            message("Hi Maria!", true),
            message("Hey! How are you?", false),
          ],
        },
      ],
    });
    renderApp("/matches/match-Maria");

    const list = await screen.findByRole("list", {
      name: "Messages with Maria",
    });
    const items = within(list)
      .getAllByRole("listitem")
      .filter((item) => item.textContent);
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("You: Hi Maria!");
    expect(items[0]).toHaveClass("chat-message--mine");
    expect(items[1]).toHaveTextContent("Maria: Hey! How are you?");
    expect(items[1]).toHaveClass("chat-message--theirs");
    expect(screen.getByAltText("Maria's profile photo")).toBeInTheDocument();
  });

  it("invites the user to say hi in an empty conversation", async () => {
    mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [{ status: 200, body: [] }],
    });
    renderApp("/matches/match-Maria");

    expect(await screen.findByText("Say hi to Maria! 👋")).toBeInTheDocument();
  });

  it("sends a trimmed message, shows it, and clears the box", async () => {
    const requests = mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [{ status: 200, body: [] }],
      [SEND]: [{ status: 201, body: message("Want to grab coffee?", true) }],
    });
    const user = userEvent.setup();
    renderApp("/matches/match-Maria");

    // The box is disabled until the conversation loads.
    await screen.findByText("Say hi to Maria! 👋");
    const box = screen.getByLabelText("Message");
    await user.type(box, "  Want to grab coffee?  ");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("Want to grab coffee?")).toBeInTheDocument();
    expect(requests.find((r) => r.route === SEND)?.body).toEqual({
      body: "Want to grab coffee?",
    });
    expect(box).toHaveValue("");
  });

  it("sends with Enter but not with Shift+Enter", async () => {
    const requests = mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [{ status: 200, body: [] }],
      [SEND]: [{ status: 201, body: message("line one\nline two", true) }],
    });
    const user = userEvent.setup();
    renderApp("/matches/match-Maria");

    // The box is disabled until the conversation loads.
    await screen.findByText("Say hi to Maria! 👋");
    const box = screen.getByLabelText("Message");
    await user.type(box, "line one{Shift>}{Enter}{/Shift}line two");
    expect(countRequests(requests, SEND)).toBe(0);

    await user.keyboard("{Enter}");

    await screen.findByText(/line one/);
    expect(requests.find((r) => r.route === SEND)?.body).toEqual({
      body: "line one\nline two",
    });
  });

  it("doesn't send a blank message", async () => {
    const requests = mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [{ status: 200, body: [] }],
    });
    const user = userEvent.setup();
    renderApp("/matches/match-Maria");

    await screen.findByText("Say hi to Maria! 👋");
    await user.type(screen.getByLabelText("Message"), "   ");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByText("Write a message first"),
    ).toBeInTheDocument();
    expect(countRequests(requests, SEND)).toBe(0);
  });

  it("explains a failed send and keeps the text for retrying", async () => {
    mockApi({
      "GET /matches": [{ status: 200, body: [match("Maria")] }],
      [CHAT]: [{ status: 200, body: [] }],
      [SEND]: [{ status: 500, body: { message: "Something went wrong" } }],
    });
    const user = userEvent.setup();
    renderApp("/matches/match-Maria");

    // The box is disabled until the conversation loads.
    await screen.findByText("Say hi to Maria! 👋");
    const box = screen.getByLabelText("Message");
    await user.type(box, "Hello?");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(
      await screen.findByText("Message failed to send: Something went wrong"),
    ).toBeInTheDocument();
    expect(box).toHaveValue("Hello?");
  });

  it(
    "picks up new messages by polling every 3 seconds",
    { timeout: 10_000 },
    async () => {
      const requests = mockApi({
        "GET /matches": [{ status: 200, body: [match("Maria")] }],
        [CHAT]: [
          { status: 200, body: [message("Hi!", true)] },
          {
            status: 200,
            body: [message("Hi!", true), message("Hey, what's up?", false)],
          },
        ],
      });
      renderApp("/matches/match-Maria");

      await screen.findByText("Hi!");
      expect(screen.queryByText("Hey, what's up?")).not.toBeInTheDocument();

      expect(
        await screen.findByText("Hey, what's up?", {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(countRequests(requests, CHAT)).toBeGreaterThanOrEqual(2);
    },
  );

  it("says when a conversation isn't available", async () => {
    mockApi({
      "GET /matches": [{ status: 200, body: [] }],
      "GET /matches/someone-elses/messages": [
        { status: 404, body: { message: "Match not found" } },
      ],
    });
    renderApp("/matches/someone-elses");

    expect(
      await screen.findByRole("heading", {
        name: "This conversation isn't available",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Matches" }),
    ).toHaveAttribute("href", "/matches");
  });
});
