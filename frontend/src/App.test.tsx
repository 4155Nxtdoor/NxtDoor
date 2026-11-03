import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeJwt, mockFetch, renderApp } from "./test/renderApp";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

async function fillLogin(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("UNCC Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log In" }));
}

describe("routing", () => {
  it("sends signed-out users to the login page", () => {
    renderApp("/");
    expect(
      screen.getByRole("heading", { name: "Welcome back!" }),
    ).toBeInTheDocument();
  });

  it("restores a stored, unexpired session", async () => {
    localStorage.setItem(
      "nxtdoor.auth",
      JSON.stringify({ token: fakeJwt(), email: "student@charlotte.edu" }),
    );
    renderApp("/login");
    expect(
      await screen.findByRole("heading", { name: "Hey, student! 👋" }),
    ).toBeInTheDocument();
  });

  it("discards an expired session", () => {
    localStorage.setItem(
      "nxtdoor.auth",
      JSON.stringify({ token: fakeJwt(-60), email: "student@charlotte.edu" }),
    );
    renderApp("/");
    expect(
      screen.getByRole("heading", { name: "Welcome back!" }),
    ).toBeInTheDocument();
  });
});

describe("login", () => {
  it("rejects non-@charlotte.edu emails without calling the API", async () => {
    const fetchMock = mockFetch();
    renderApp("/login");
    await fillLogin("student@gmail.com", "password123");

    expect(
      await screen.findByText("Use your @charlotte.edu email"),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stores the JWT and opens the app on success", async () => {
    const token = fakeJwt();
    const fetchMock = mockFetch({
      status: 200,
      body: { token, email: "student@charlotte.edu" },
    });
    renderApp("/login");
    await fillLogin("student@charlotte.edu", "password123");

    expect(
      await screen.findByRole("heading", { name: "Hey, student! 👋" }),
    ).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("nxtdoor.auth")!).token).toBe(token);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/auth\/login$/);
  });

  it("shows the backend's message and offers a resend for unverified accounts", async () => {
    mockFetch({
      status: 403,
      body: { message: "Please verify your email before logging in" },
    });
    renderApp("/login");
    await fillLogin("student@charlotte.edu", "password123");

    expect(
      await screen.findByText("Please verify your email before logging in"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Resend verification email" }),
    ).toBeInTheDocument();
  });

  it("shows the backend's message for a wrong password", async () => {
    mockFetch({
      status: 401,
      body: { message: "Incorrect email or password" },
    });
    renderApp("/login");
    await fillLogin("student@charlotte.edu", "wrong-password");

    expect(
      await screen.findByText("Incorrect email or password"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Resend verification email" }),
    ).not.toBeInTheDocument();
  });
});

describe("sign up", () => {
  it("requires matching passwords", async () => {
    const fetchMock = mockFetch();
    const user = userEvent.setup();
    renderApp("/signup");
    await user.type(
      screen.getByLabelText("UNCC Email"),
      "student@charlotte.edu",
    );
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password124");
    await user.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(
      await screen.findByText("Passwords don't match"),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("tells the user to check their email", async () => {
    const fetchMock = mockFetch({
      status: 201,
      body: { message: "Check your email to verify your account" },
    });
    const user = userEvent.setup();
    renderApp("/signup");
    await user.type(
      screen.getByLabelText("UNCC Email"),
      "student@charlotte.edu",
    );
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(
      await screen.findByRole("heading", { name: "Check your email" }),
    ).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      email: "student@charlotte.edu",
      password: "password123",
    });
  });
});

describe("email verification", () => {
  it("verifies the token from the link exactly once", async () => {
    const fetchMock = mockFetch({
      status: 200,
      body: { message: "Email verified" },
    });
    renderApp("/verify?token=abc123");

    expect(
      await screen.findByRole("heading", { name: "Email verified" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/auth\/verify\?token=abc123$/);
  });

  it("offers a new link when the token is rejected", async () => {
    mockFetch({
      status: 400,
      body: { message: "Verification token has expired" },
    });
    renderApp("/verify?token=old");

    expect(
      await screen.findByText("Verification token has expired"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText("UNCC Email")).toBeInTheDocument(),
    );
  });
});
