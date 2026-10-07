# Technical Stack Document

This document lists every major technology choice for the project, along with the reasoning behind it. For now, **default to whatever's listed here** rather than introducing a new library mid-sprint — consistency matters more than any individual tool being "the best".

---

## 1. Frontend

| Layer | Choice | Notes |
|---|---|---|
| Language | **TypeScript** | Catches integration mistakes against the backend contract before runtime. |
| Framework | **React** | Team's chosen framework — large ecosystem, easy to find help/examples. |
| Build tool | **Vite** | Do not use Create React App — it's deprecated. Vite is the current community-standard React starting point and is fast enough to not matter for a project this size. |
| Routing | **React Router** | Standard choice, well-documented, no reason to deviate. |
| Server state | **TanStack Query (React Query)** | Handles caching/loading/error states for API calls so you're not individually creating `useEffect` + `useState` fetch logic five different ways across the team. |
| Local/UI state | **React Context**, or **Zustand** if state gets complex | For a swipe app, most "state" is really server state (candidates, matches). Don't reach for Redux — it's unnecessary overhead for this scope. |
| Styling | **CSS** | Pick one styling approach and enforce it team-wide (see Conventions below). Simple CSS used since it's generally well known.
| Forms/validation | **React Hook Form + Zod** | Zod schemas can be shared/mirrored with backend validation logic conceptually, and RHF cuts down boilerplate for signup/profile forms. |
| Swipe interaction | **`react-tinder-card`** or manual drag handling via **Framer Motion** | Either is fine; `react-tinder-card` is purpose-built and will save time. |
| Messaging (client) | **TanStack Query with `refetchInterval` (polling)** | Poll a match's message endpoint every 3-5 seconds while a chat is open. See section 4a below for why this is preferred over WebSockets for MVP. |

## 2. Backend

| Layer | Choice | Notes |
|---|---|---|
| Language | **Java 21 (LTS)** | Team's chosen language. Java 25 was tried and rolled back for Maven/dependency compatibility. |
| Framework | **Spring Boot 3.x** | Heavier than strictly necessary for this scope, but the offers plenty of the necessary tools to get this working. |
| Build tool | **Maven** | Slightly more common in practice than Gradle and has more copy-pasteable Spring Initializr defaults. |
| Web layer | **Spring Web (MVC)** | Standard REST controllers. |
| Persistence | **Spring Data JPA** | Standard repository pattern — don't hand-write SQL unless a query genuinely needs it. |
| Auth | **Spring Security + JWT** | Stateless auth is simplest to reason about across a REST API consumed by a separate SPA. Avoid session-based auth here — it adds CORS/cookie complexity that isn't worth it for this scope. |
| Validation | **Jakarta Bean Validation (`@Valid`, `@NotNull`, etc.)** | Built into Spring, no reason to add anything else. |
| Password hashing | **BCrypt (via Spring Security's `PasswordEncoder`)** | Comes free with Spring Security — use it, never store plaintext. |
| Migrations | **Flyway** | Simpler mental model than Liquibase (plain versioned SQL files); everyone can read a `.sql` file without learning Liquibase's XML/YAML DSL. |
| Boilerplate reduction | **Lombok** (optional) | Nice-to-have for cutting down getter/setter noise; not required. |
| Messaging (server) | Plain REST endpoints (`POST`/`GET` on a `Message` resource scoped to a match) | No WebSocket/STOMP setup required — see section 4a for reasoning. |

### 2a. Real-Time Messaging Approach

**Recommendation: REST + client-side polling, not WebSockets, for MVP.**

| Option | Verdict |
|---|---|
| **REST + polling** | ✅ **Recommended.** A `GET /matches/{id}/messages` endpoint polled every few seconds from the frontend is simple to build, simple to test, and simple to reason about when something breaks — important given the timeline. Messages will feel slightly delayed (a few seconds), which is a reasonable tradeoff for an MVP demo. |
| **WebSockets (Spring STOMP + a WS client)** | Gives a true real-time feel, but adds real integration risk: a second connection protocol to configure, secure, and debug across frontend/backend, on top of everything else in Week 4. Reasonable as a **post-MVP enhancement** if time remains after core scope is done, not recommended as the initial approach. |

## 3. Database

| Layer | Choice | Notes |
|---|---|---|
| Database | **PostgreSQL** | Team's chosen database — strong fit for relational data like users, matches, and messages. |
| Hosting (free) | **Neon** | Offers a free serverless Postgres instance with no card required.

## 4. Image Storage

**Recommendation: Cloudinary (free tier).**

| Option | Verdict |
|---|---|
| **Cloudinary** | ✅ **Recommended.** Offers a free tier, generous limits for a POC's worth of profile photos, includes CDN delivery + on-the-fly resizing, simple SDKs for both Spring Boot and React. |
| Amazon S3 | Workable, but requires an AWS account with billing enabled, the free tier is time-limited (12 months, new accounts only), and it's easy to forget to tear down and get billed after the course ends. More setup (buckets, IAM policies) than this project needs. |
| Supabase Storage | Fine alternative if you're already using Supabase for Postgres — S3-compatible API, also free. |

## 5. Email (Verification)

| Option | Verdict |
|---|---|
| **Resend** or **Brevo** (free tier) | ✅ **Recommended.** Both offer free transactional email sending (Brevo: 300/day, Resend: 3,000/mo) with a proper API/SDK — reliable delivery without fighting spam filters. |
| Raw SMTP via Spring Mail + personal Gmail | Works in a pinch, zero signup, but Gmail rate-limits and sometimes flags automated sends — fine as a fallback if a dedicated provider proves annoying to set up, not recommended as the primary plan. |

## 6. Hosting / Deployment

| Layer | Choice | Notes |
|---|---|---|
| Frontend | **CloudFlare Pages** (free tier) | Trivial to connect to a GitHub repo, auto-deploys on push to `main`. |
| Backend | **Render** or **Railway** (free tier) | Both support Spring Boot via Docker or native buildpacks. Note: free tiers spin down after inactivity — expect a ~30-60s cold start on the first request after idle. Acceptable for a simple demos; just don't get forget to start up early — hit the URL a minute before any showcase. |
| Database | Neon (see above) | Same provider as chosen in section 3. |

## 7. Testing

| Layer | Choice |
|---|---|
| Backend | **JUnit 5 + Mockito** (comes with Spring Boot Starter Test) |
| Frontend | **Vitest + React Testing Library** |

Testing depth expectation for this project: cover core logic (matching, auth gating, email domain restriction) — full coverage is not a goal given the timeline.

## 8. CI/CD

- **GitHub Actions**: one workflow that runs backend tests (`mvn test`) and frontend tests/build (`npm run build`) on every PR to `main`. Keep it simple — this is meant to catch broken builds before merge, not be a full pipeline.

## 9. Conventions

- **Branching:** GitHub Flow — `main` is always deployable; work happens on `feature/<short-description>` branches, merged via PR with at least one teammate's review.
- **Package/folder structure:** Follow standard Spring Boot layering (`controller` / `service` / `repository` / `model` / `dto`) and standard Vite React structure (`src/components`, `src/pages`, `src/hooks`, `src/api`). Don't invent a custom structure — stick to what's idiomatic so anyone on the team (or grader) can navigate it immediately.
- **API contract:** REST, JSON, versionless is fine for this scope (`/api/...`, no `/v1/`).
- **Env config:** `.env` files (gitignored) for both frontend and backend; commit a `.env.example` in each so teammates know what variables are needed.
