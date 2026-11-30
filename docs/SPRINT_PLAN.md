# MVP Sprint Plan

**Team size:** 5
**Timeline:** 6 weeks to MVP demo

## Team Structure

- **Track A (backend-focused):** owns schema design, endpoints, and business logic for that week's feature.
- **Track B (frontend-focused):** owns the UI and data-fetching layer for that week's feature, wiring into whatever Track A ships (working against a shared API contract agreed on at the start of the week, so both tracks can work in parallel without blocking each other).

With 5 people, tracks won't always split evenly (e.g., 3-and-2) — that's fine, and the split doesn't need to be fixed for the whole project. Rotate who's on each each track as needed, and let team members shift between tracks within a week if one side is blocked and the other is ahead. Infra/deployment and code review are shared responsibilities owned by whichever track's service they touch (e.g., backend deploy pipeline is a Track A task, frontend deploy pipeline is a Track B task) rather than one dedicated role.

**Coordination note:** at the start of each week, spend 15-20 minutes as a full group agreeing on the API contract (request/response shape) for that week's feature *before* the tracks go off in parallel. This is what lets backend and frontend work simultaneously instead of frontend waiting on backend to finish first.

**Review process:** every PR requires at least one review from someone on the other track before merging — this doubles as a lightweight way to keep both tracks aware of what the other is building.

---

## Week 0 — Setup (all hands)

Not a feature week, purely foundation.

- [x] Repo scaffolding: monorepo (frontend/backend) — document this decision in the README.
- [x] Project file structure established (.gitkeep files in empty folders are fine for now)
- [x] Spring Boot project initialized (Spring Initializr) with base dependencies from `TECHNICAL_STACK.md`.
- [x] Vite + React + TS project initialized with CSS configured.
- [x] Postgres instance provisioned (Neon) and connection verified from Spring Boot.
- [x] Cloudinary account created, credentials in `.env.example`.
- [x] Email provider (Resend/Brevo) account created.
- [x] GitHub Actions skeleton (build + test on PR).
- [ ] Rough wireframes for signup, profile, swipe deck, matches, and chat screens (doesn't need to be Figma-polished — a whiteboard photo is fine).

**Track completion:** [x] Track A complete for Week 0  |  [ ] Track B complete for Week 0

**Decisions to lock in before Week 1:** Who's on Track A vs. Track B for Week 1.

---

## Week 1 — Auth Foundation

**Track A checklist**

- [x] `User` entity + schema (Flyway migration)
- [x] Registration endpoint with `@charlotte.edu` domain validation
- [x] Password hashing
- [x] Email verification flow (send token, verify endpoint)
- [x] Login endpoint issuing a JWT
- [ ] Backend deployment pipeline stood up — *deferred: the app is demoed locally, so no deploy target yet. CI builds the Docker image.*

**Track B checklist**

- [x] App routing/shell
- [x] Signup and login pages wired to endpoints as Track A ships them mid-week (plus the `/verify` page the email links to)
- [x] Global auth state (store JWT, protected route wrapper)
- [x] Base design system components (button, input, card) in plain CSS
- [ ] Frontend deployment pipeline stood up — *deferred: the app is demoed locally. Frontend CI (lint, test, build) is in place.*

**Track completion:** [x] Track A complete for Week 1  |  [ ] Track B complete for Week 1

**Definition of done:** A user can sign up with a `@charlotte.edu` email, verify it, and log in — end to end, deployed.

**JWT shape + expiration policy (see `API_CONTRACT.md`):**
- JWT: HS256, `sub` = email, expires 24h after login; the frontend keeps it in `localStorage` and signs out on expiry or any `401`.
- Verification email: sent via Gmail SMTP from `nxtdoor.onboarding@gmail.com`, subject "Verify your NxtDoor account", links to the frontend's `/verify?token=…`, token valid 24h, and users can request a new one. If sending fails, the link is written to the backend log.
- Login errors: non-`@charlotte.edu` → "A @charlotte.edu email is required" (also checked client-side); wrong password → "Incorrect email or password"; unverified → "Please verify your email before logging in" plus a "Resend verification email" button.

---

## Week 2 — Profiles

**Track A checklist**

- [x] `Profile` entity (bio, interest tags, linked to `User`)
- [x] CRUD endpoints for profile create/update/fetch
- [x] Photo upload endpoint (accepts image, pushes to Cloudinary, stores resulting URL)

**Track B checklist**

- [x] Profile creation/edit form (React Hook Form + Zod)
- [x] Photo upload UI
- [x] Profile view component (reused later for swipe cards) — `ProfileCard`

**Track completion:** [x] Track A complete for Week 2  |  [x] Track B complete for Week 2

**Definition of done:** A logged-in user can create/edit a profile with at least one photo, and it persists and displays correctly after refresh.

**Backend defaults:** 6 photos max, 10 MB each, kept in upload order (first = main photo), deletable; `name` required, `bio` and interests optional; interests are free text, up to 10 tags of up to 50 characters, deduplicated ignoring case. See `API_CONTRACT.md`.


---

## Week 3 — Swipe, Match & Matches List

**Track A checklist**

- [x] `Swipe` entity
- [x] `Match` entity
- [x] Candidate-discovery endpoint (returns one unswiped profile at a time, excluding self)
- [x] Swipe-submission endpoint
- [x] Match-creation logic (mutual "yes" → create `Match` row)
- [x] Matches-list endpoint

**Track B checklist**

- [ ] Swipe deck UI (`react-tinder-card` or Framer Motion) — *partial: `/discover` shows one profile card at a time, but there's no swipe gesture yet*
- [x] Yes/No buttons as a non-gesture fallback — Pass / Like on `/discover`
- [x] "It's a Match!" UI moment — `MatchScreen` opens on `/discover` when a like completes a match
- [x] Matches list screen — `/matches` lists matches newest first; each opens its chat
- [x] Wiring to discovery/swipe/matches-list endpoints

**Track completion:** [x] Track A complete for Week 3  |  [ ] Track B complete for Week 3

**Definition of done:** Two test accounts can swipe on each other, see a match trigger, and see each other in their matches list. This is the heart of the demo — don't move on to Week 4 until it's solid, since messaging depends on matches existing.

**Decisions to lock in before this week is done:** what determines candidate order (random is fine, but agree on it); what happens when a user runs out of candidates; whether match-creation logic has an automated test before merging (recommended, since it's the one piece of business logic that needs to be provably correct, not just look right in a demo).

**Decided (see `API_CONTRACT.md`):**
- Candidate order: random. Only verified users with a complete profile (at least one photo) are shown, never yourself, and each person at most once.
- Out of candidates: `GET /api/discover` returns `204 No Content`; the frontend shows a "That's all for now" screen (exact design is Track B's call).
- Automated tests: yes. `SwipeAndMatchFlowTest` covers mutual yes → one match visible to both, no match unless both say yes, simultaneous "yes" swipes creating only one match, each profile shown once, random order, and swipe validation.
- You need your own complete profile (with at least one photo) before discovering or swiping (`403` otherwise), so a match always has a profile to show.

---

## Week 4 — Messaging

**Track A checklist**

- [x] `Message` entity (linked to a `Match`)
- [x] Send-message endpoint
- [x] Fetch-messages-by-match endpoint (paginated or not — see decision below)

**Track B checklist**

- [x] Chat UI opened from a match — `/matches/:matchId`, from the matches list or "Start Chatting" on the match screen
- [x] Message list + send box — Enter sends, Shift+Enter adds a line; a failed send shows the error and keeps the text
- [x] Polling wired to the fetch-messages endpoint — every 3 seconds while the chat is open and the tab is visible (see `TECHNICAL_STACK.md` section 2a for the recommended polling approach over WebSockets)

**Track completion:** [x] Track A complete for Week 4  |  [x] Track B complete for Week 4

**Definition of done:** Two matched test accounts can exchange messages and see each other's messages appear within the polling interval, both locally and on the deployed environment.

**Decisions to lock in before this week is done:** polling interval (recommend starting at 3-5 seconds); whether message history is paginated or loaded in full per match; what happens if a message is sent to a match that's since been removed (only relevant if un-match, a stretch goal, gets built).

**Decided (see `API_CONTRACT.md`):**
- Polling interval: 3 seconds while a chat is open (TanStack Query `refetchInterval: 3000`).
- History: not paginated. Each poll loads the full conversation, oldest first; conversations are small at class scale.
- Removed matches: only the two users in an existing match can read or send. Anyone else, or a match that doesn't exist (including one deleted later by un-match), gets `404 "Match not found"`.
- Messages: 1–1000 characters, trimmed. `MessagingFlowTest` covers sending, ordering, separate conversations, the participants-only rule, and validation.

---

## Week 5 — Polish, QA, Demo Prep (all hands)

- [x] Cross-browser/cross-device pass on all core flows, including chat. — *automated walkthrough in Chrome and Edge at desktop and phone sizes; Firefox and Safari weren't tested*
- [x] Seed script for realistic-looking demo data (several fake profiles with varied interests/photos, and a couple of pre-existing matches with sample chat history) so the live demo doesn't rely on typing everything in front of the class.
- [x] Fix whatever issues turn up in a full internal walkthrough of the app as if it were the real demo. — *only issue found: Pass/Like fell below the fold on laptop screens (fixed)*
- [x] Security sanity check: confirm every non-public endpoint actually requires a valid JWT, and that messages can only be read/sent by the two users on that match. — *only the four `/api/auth/*` routes are public; integration tests confirm `401` without a JWT and `404` for anyone outside a match*
- [x] Basic error states (failed login, no more candidates to swipe, message failed to send, etc.) — don't let the demo hit a raw stack trace.
- [ ] Prepare demo script: who presents which part, and a fallback plan if the free-tier backend is cold-starting right as the demo starts. — *draft script (accounts, steps, fallbacks) is with the team for review; presenters still need to be assigned*

**Track completion:** [ ] Track A complete for Week 5  |  [ ] Track B complete for Week 5

**Decisions to lock in before this week is done:** final demo script/order and who presents each section; whether any stretch goals (un-match, block/report) made it in and need to be included in the walkthrough.

---

## Adjusting This Plan

- If timeline pressure builds, the most compressible weeks are 1 and 2 (auth + profile are the least interdependent features and could run concurrently if the team has bandwidth).
- If time opens up, reasonable adds are: un-match/block-report (already listed as stretch in the PRD), upgrading messaging to WebSockets for true real-time delivery, or better candidate filtering by shared interest tags.
