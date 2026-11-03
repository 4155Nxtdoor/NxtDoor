import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "../types/profile";
import { fakeJwt, mockFetch, renderApp } from "../test/renderApp";

const photo = (n: number) => `https://res.cloudinary.com/demo/photo-${n}.jpg`;

function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "profile-1",
    userId: "user-1",
    name: "Sam",
    bio: "Second-year CS student.",
    interests: ["Hiking", "Chess"],
    photoUrls: [photo(1)],
    ...overrides,
  };
}

function imageFile(name = "me.jpg", type = "image/jpeg") {
  return new File([new Uint8Array([1, 2, 3])], name, { type });
}

/** The [url, init] of the nth fetch call. */
function call(fetchMock: ReturnType<typeof mockFetch>, n: number) {
  return fetchMock.mock.calls[n] as [string, RequestInit];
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

describe("profile page", () => {
  it("guides a new user to save details before uploading photos", async () => {
    const saved = profile({ photoUrls: [], interests: ["Hiking", "Chess"] });
    const fetchMock = mockFetch(
      { status: 404, body: { message: "Profile not found" } },
      { status: 200, body: saved },
    );
    const user = userEvent.setup();
    renderApp("/profile");

    expect(
      await screen.findByRole("heading", {
        name: "Build your NxtDoor profile",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Save your details above to unlock photo uploads."),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Name"), "Sam");
    await user.type(
      screen.getByLabelText("Interests (optional)"),
      "Hiking, chess, Chess ,",
    );
    await user.click(screen.getByRole("button", { name: "Save profile" }));

    expect(
      await screen.findByText("Your profile details have been saved! 💚"),
    ).toBeInTheDocument();
    const [url, init] = call(fetchMock, 1);
    expect(url).toMatch(/\/api\/profile$/);
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body as string)).toEqual({
      name: "Sam",
      bio: "",
      interests: ["Hiking", "chess"],
    });
    expect(screen.getByLabelText("Choose a photo")).toBeInTheDocument();
    expect(
      screen.getByText(
        "You're almost there! Add a profile photo to complete your profile.",
      ),
    ).toBeInTheDocument();
  });

  it("loads a saved profile into the form and preview", async () => {
    mockFetch({ status: 200, body: profile() });
    renderApp("/profile");

    expect(await screen.findByLabelText("Name")).toHaveValue("Sam");
    expect(screen.getByLabelText("Interests (optional)")).toHaveValue(
      "Hiking, Chess",
    );
    expect(
      screen.getByRole("progressbar", { name: "Profile completion" }),
    ).toHaveAttribute("aria-valuenow", "100");

    const preview = screen.getByRole("complementary", {
      name: "Saved profile preview",
    });
    expect(
      within(preview).getByRole("heading", { name: "Sam" }),
    ).toBeInTheDocument();
    expect(within(preview).getByText("Chess")).toBeInTheDocument();
    expect(
      within(preview).getByAltText("Sam's main profile photo"),
    ).toHaveAttribute("src", photo(1));
  });

  it("rejects more than 10 interests without calling the API", async () => {
    const fetchMock = mockFetch({ status: 200, body: profile() });
    const user = userEvent.setup();
    renderApp("/profile");

    const interests = await screen.findByLabelText("Interests (optional)");
    await user.clear(interests);
    await user.type(
      interests,
      Array.from({ length: 11 }, (_, i) => `tag${i}`).join(", "),
    );
    await user.click(screen.getByRole("button", { name: "Save profile" }));

    expect(
      await screen.findByText("Choose at most 10 different interests"),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uploads a chosen photo and shows it", async () => {
    const fetchMock = mockFetch(
      { status: 200, body: profile() },
      { status: 200, body: profile({ photoUrls: [photo(1), photo(2)] }) },
    );
    const user = userEvent.setup();
    renderApp("/profile");

    await user.upload(
      await screen.findByLabelText("Choose a photo"),
      imageFile(),
    );
    expect(screen.getByText("Selected: me.jpg")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Upload photo" }));

    expect(
      await screen.findByText("Photo uploaded successfully! 📸"),
    ).toBeInTheDocument();
    const [url, init] = call(fetchMock, 1);
    expect(url).toMatch(/\/api\/profile\/photos$/);
    expect(init.method).toBe("POST");
    expect((init.body as FormData).get("photo")).toBeInstanceOf(File);
    expect(screen.getByText("2 / 6 photos")).toBeInTheDocument();
  });

  it("rejects non-images and photos over 10 MB before uploading", async () => {
    const fetchMock = mockFetch({ status: 200, body: profile() });
    // applyAccept: false lets the test pick a file the browser picker would hide.
    const user = userEvent.setup({ applyAccept: false });
    renderApp("/profile");
    const input = await screen.findByLabelText("Choose a photo");

    await user.upload(input, imageFile("notes.pdf", "application/pdf"));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Choose an image file.",
    );

    const tooBig = imageFile("huge.jpg");
    Object.defineProperty(tooBig, "size", { value: 10 * 1024 * 1024 + 1 });
    await user.upload(input, tooBig);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Photos must be 10 MB or smaller.",
    );

    expect(screen.getByRole("button", { name: "Upload photo" })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("removes a photo", async () => {
    const fetchMock = mockFetch(
      { status: 200, body: profile({ photoUrls: [photo(1), photo(2)] }) },
      { status: 200, body: profile({ photoUrls: [photo(2)] }) },
    );
    const user = userEvent.setup();
    renderApp("/profile");

    await user.click(
      await screen.findByRole("button", { name: "Remove photo 1" }),
    );

    expect(await screen.findByText("Photo removed.")).toBeInTheDocument();
    const [url, init] = call(fetchMock, 1);
    expect(init.method).toBe("DELETE");
    expect(url).toContain(
      `/profile/photos?url=${encodeURIComponent(photo(1))}`,
    );
    expect(screen.getByText("1 / 6 photos")).toBeInTheDocument();
  });

  it("stops offering uploads at the 6-photo limit", async () => {
    mockFetch({
      status: 200,
      body: profile({ photoUrls: [1, 2, 3, 4, 5, 6].map(photo) }),
    });
    renderApp("/profile");

    expect(
      await screen.findByText(/You have reached the 6-photo limit/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Choose a photo")).not.toBeInTheDocument();
  });

  it("shows the server's message when a save fails", async () => {
    mockFetch(
      { status: 200, body: profile() },
      { status: 400, body: { message: "name size must be between 0 and 100" } },
    );
    const user = userEvent.setup();
    renderApp("/profile");

    await user.click(
      await screen.findByRole("button", { name: "Save profile" }),
    );

    expect(
      await screen.findByText("name size must be between 0 and 100"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Sam");
  });
});
