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

- Repo scaffolding: monorepo (frontend/backend) — document it this decision in the README.
- Project file structure established (.gitkeep files in empty folders are fine for now)
- Spring Boot project initialized (Spring Initializr) with base dependencies from `TECHNICAL_STACK.md`.
- Vite + React + TS project initialized with CSS configured.
- Postgres instance provisioned (Neon) and connection verified from Spring Boot.
- Cloudinary account created, credentials in `.env.example`.
- Email provider (Resend/Brevo) account created.
- GitHub Actions skeleton (build + test on PR).
- Rough wireframes for signup, profile, swipe deck, matches, and chat screens (doesn't need to be Figma-polished — a whiteboard photo is fine).

**Decisions to lock in before Week 1:** Who's on Track A vs. Track B for Week 1.

---

## Week 1 — Auth Foundation

**Track A:** `User` entity + schema (Flyway migration), registration endpoint with `@charlotte.edu` domain validation, password hashing, email verification flow (send token, verify endpoint), login endpoint issuing a JWT, backend deployment pipeline stood up.

**Track B:** App routing/shell, signup and login pages wired to endpoints as Track A ships them mid-week, global auth state (store JWT, protected route wrapper), base design system components (button, input, card) in Tailwind, frontend deployment pipeline stood up.

**Definition of done:** A user can sign up with a `@charlotte.edu` email, verify it, and log in — end to end, deployed.

**Decisions to lock in before this week is done:** JWT payload shape and token expiration policy; exact wording/format of the verification email; what error the frontend shows for an unverified or non-`@charlotte.edu` login attempt.

---

## Week 2 — Profiles

**Track A:** `Profile` entity (bio, interest tags, linked to `User`), CRUD endpoints for profile create/update/fetch, photo upload endpoint (accepts image, pushes to Cloudinary, stores resulting URL).

**Track B:** Profile creation/edit form (React Hook Form + Zod), photo upload UI, profile view component (reused later for swipe cards).

**Definition of done:** A logged-in user can create/edit a profile with at least one photo, and it persists and displays correctly after refresh.

**Decisions to lock in before this week is done:** max photo count/size per profile; required vs. optional profile fields; how interest tags are represented (free text vs. a fixed tag list) and who's responsible for testing the upload flow end-to-end together, since it's the piece most likely to cause cross-track friction.

---

## Week 3 — Swipe, Match & Matches List

**Track A:** `Swipe` entity, `Match` entity, candidate-discovery endpoint (returns one unswiped profile at a time, excluding self), swipe-submission endpoint, match-creation logic (mutual "yes" → create `Match` row), matches-list endpoint.

**Track B:** Swipe deck UI (`react-tinder-card` or Framer Motion), Yes/No buttons as a non-gesture fallback, "It's a Match!" UI moment, matches list screen, wiring to discovery/swipe/matches-list endpoints.

**Definition of done:** Two test accounts can swipe on each other, see a match trigger, and see each other in their matches list. This is the heart of the demo — don't move on to Week 4 until it's solid, since messaging depends on matches existing.

**Decisions to lock in before this week is done:** what determines candidate order (random is fine, but agree on it); what happens when a user runs out of candidates; whether match-creation logic has an automated test before merging (recommended, since it's the one piece of business logic that needs to be provably correct, not just look right in a demo).

---

## Week 4 — Messaging

**Track A:** `Message` entity (linked to a `Match`), send-message endpoint, fetch-messages-by-match endpoint (paginated or not — see decision below).

**Track B:** Chat UI opened from a match, message list + send box, polling wired to the fetch-messages endpoint (see `TECHNICAL_STACK.md` section 2a for the recommended polling approach over WebSockets).

**Definition of done:** Two matched test accounts can exchange messages and see each other's messages appear within the polling interval, both locally and on the deployed environment.

**Decisions to lock in before this week is done:** polling interval (recommend starting at 3-5 seconds); whether message history is paginated or loaded in full per match; what happens if a message is sent to a match that's since been removed (only relevant if un-match, a stretch goal, gets built).

---

## Week 5 — Polish, QA, Demo Prep (all hands)

- Cross-browser/cross-device pass on all core flows, including chat.
- Seed script for realistic-looking demo data (several fake profiles with varied interests/photos, and a couple of pre-existing matches with sample chat history) so the live demo doesn't rely on typing everything in front of the class.
- Fix whatever issues turn up in a full internal walkthrough of the app as if it were the real demo.
- Security sanity check: confirm every non-public endpoint actually requires a valid JWT, and that messages can only be read/sent by the two users on that match.
- Basic error states (failed login, no more candidates to swipe, message failed to send, etc.) — don't let the demo hit a raw stack trace.
- Prepare demo script: who presents which part, and a fallback plan if the free-tier backend is cold-starting right as the demo starts.

**Decisions to lock in before this week is done:** final demo script/order and who presents each section; whether any stretch goals (un-match, block/report) made it in and need to be included in the walkthrough.

---

## Adjusting This Plan

- If timeline pressure builds, the most compressible weeks are 1 and 2 (auth + profile are the least interdependent features and could run concurrently if the team has bandwidth).
- If time opens up, reasonable adds are: un-match/block-report (already listed as stretch in the PRD), upgrading messaging to WebSockets for true real-time delivery, or better candidate filtering by shared interest tags.
