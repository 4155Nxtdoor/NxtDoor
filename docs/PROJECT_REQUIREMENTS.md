# Project Requirements Document (PRD)

**Project Name:** TBD
**Scope:** Web application (pivoted from originally-planned mobile app)

---

## 1. Overview

A web application that replicates the core Tinder interaction loop (swipe-to-express-interest, mutual match) but framed around **platonic friend-finding** rather than dating. Users create a profile, swipe through candidate profiles from other verified students at the university, and are notified when a mutual match occurs.

This is a **proof-of-concept built for a single academic term** and is not expected to be maintained or operated after the course ends. Requirements below are scoped accordingly.

## 2. Goals

- Demonstrate a complete, working full-stack application with a real database, real auth, and a real (if simple) matching algorithm.
- Ship a working MVP within the sprint timeline, with room for one or two stretch features if time allows.

## 3. Non-Goals

- This is explicitly **not** trying to be a production-ready, scalable social platform.
- No requirement to support any school other than UNCC.
- No requirement to survive past the semester (informs infra/cost decisions — see `TECHNICAL_STACK.md`).

## 4. User Personas

- **The Student User:** A verified student at the university looking to meet other students platonically based on shared interests. Primary and only persona for MVP — no admin/moderator persona in scope unless time allows.

## 5. Core User Stories (MVP)

1. As a new user, I can sign up with my school email address so that only verified students can use the app.
2. As a new user, I must verify my email before I can log in, so that the platform stays restricted to real students.
3. As a user, I can create a profile with a name, photo(s), short bio, and a few interest tags, so others can get a sense of who I am.
4. As a user, I can edit my profile at any time.
5. As a user, I am shown one candidate profile at a time (excluding myself and anyone I've already swiped on) and can swipe/click arrows.
6. As a user, if I swipe "yes" on someone who has also swiped "yes" on me, we become a match.
7. As a user, I can see a list of my current matches.
8. As a user, I can send and receive basic text messages with a matched user, so the match actually leads somewhere.

## 6. Stretch Goals

> Attempt only after the core loop (stories 1–8) is fully working and demoed internally.

9. As a user, I can un-match someone.
10. As a user, I can report/block another user (likely just a DB flag for MVP — no moderation queue needed).

## 7. Explicitly Out of Scope

- Native mobile apps (iOS/Android)
- Push notifications
- Video/voice chat
- Sophisticated recommendation/ranking algorithm (random or simple filter-based candidate ordering is fine)
- Payments/monetization
- Admin dashboard or analytics
- Support for multiple schools/tenants

## 8. Functional Requirements

- Registration must reject any email not ending in `@charlotte.edu`.
- Registration triggers a verification email; account cannot log in until the link is clicked.
- Passwords must be hashed (never stored in plaintext) — see stack doc for library.
- A user can only be shown as a swipe candidate once per other user (no repeat prompts on the same person).
- A match is created only when **both** users have swiped "yes" on each other.
- Profile photos must be stored somewhere durable enough to survive normal redeploys during the semester (see stack doc — this ruled out local disk storage).
- Messages can only be sent between two users who have an active match (no messaging non-matches).
- Message history for a match must persist and load in order when either user reopens the conversation.

## 9. Non-Functional Requirements

- **Security:** Basic and reasonable, not enterprise-grade. School-email gate + email verification + hashed passwords + auth-protected endpoints is sufficient for this project's threat model.
- **Performance:** Not a concern at this scale (expected users: the class + mock data). Don't spend sprint time optimizing queries.
- **Availability:** Fine to run on free-tier hosting, including services that spin down when idle. Cold-start delay on first load is an acceptable tradeoff for $0 cost.
- **Browser support:** Modern evergreen browsers only (Chrome/Firefox/Edge/Safari latest). No IE/legacy support.
- **Responsiveness:** Should be usable on both desktop and mobile browser widths since this used to be a mobile app concept and swiping benefits from a narrow layout, but a native-app-quality gesture feel is **not** required — a "Yes/No" or ←/→ buttons pair alongside any swipe gesture is a perfectly acceptable fallback.