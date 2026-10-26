# NxtDoor

NxtDoor is a web application for helping verified UNCC students find platonic
friendships through profiles, mutual interest, and messaging.

## Project Layout

- `backend/` Spring Boot REST API
- `frontend/` React + TypeScript application (Vite)
- `docs/` product requirements, technical stack, and sprint plan

## First-Time Setup

### Backend

Prerequisites:

- Java 21
- Maven 3.9+
- PostgreSQL access through the configured Neon databases

From the repository root:

```powershell
cd backend
Copy-Item .env.example .env
# Edit .env with the local database, JWT, and Cloudinary values.
mvn clean test -Dspring.profiles.active=test
```

The test profile uses `TEST_DATABASE_URL` exclusively. To run the tests
against a different database without editing `.env`, set the variable in your
shell (OS environment variables take priority over `.env`). The application fails
fast if `DATABASE_URL` and `TEST_DATABASE_URL` are missing or equal. Integration
tests clear the test database tables after each test; never point
`TEST_DATABASE_URL` at the production database.

Run the backend locally:

```powershell
cd backend
mvn spring-boot:run
```

### Demo data

Start the backend with the `seed` profile to fill the database with 15 demo
students for manual testing and the class demo:

```powershell
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=seed"
# or, against the test database: "-Dspring-boot.run.profiles=test,seed"
```

Every demo account is `demo.<name>@charlotte.edu` with the password
`nxtdoor-demo`. Log in as `demo.jane@charlotte.edu` for the demo storyline:

- Jane already has two matches with chat history (Maria and Alex).
- Chris, Jordan, and Riley have already liked Jane, so swiping yes on any of
  them shows "It's a Match!" straight away.
- Everyone else is in Jane's swipe deck. Sam and Taylor have a match of their own.

Each run deletes the previous demo accounts first (everything else they own
cascades), so re-running resets the demo. Real accounts are never touched.
Without the `seed` profile, nothing is seeded.

Flyway applies pending migrations automatically at startup. The production
database is selected by the default profile; use the `test` profile for tests
or isolated local API runs.

### Frontend

Prerequisites:

- Node.js 20.19+ or 22.12+ (required by Vite)

From the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev      # http://localhost:5173
```

Other scripts: `npm run build`, `npm test` (Vitest + React Testing Library),
and `npm run lint` (oxlint). The dev server is pinned to port 5173 to match the
backend's `FRONTEND_ORIGIN` CORS setting.

Source layout under `frontend/src/`:

- `api/` API client functions and TanStack Query hooks for backend endpoints
- `components/` reusable UI components (buttons, inputs, cards, swipe card)
- `pages/` route-level screens (signup, login, profile, swipe, matches, chat)
- `hooks/` shared custom hooks
- `context/` React Context providers (e.g. auth/JWT state)
- `types/` shared TypeScript types mirroring backend DTOs
- `assets/` static images imported by components
- `test/` Vitest setup

### Full Stack via Docker

> Placeholder: add Docker Compose configuration here once the frontend and
> local service orchestration are available.

Planned setup:

```powershell
# docker compose up --build
```

The backend image can currently be built on its own:

```powershell
cd backend
docker build --tag nxtdoor-backend:local .
```

## Backend API Foundation

Implemented backend routes include:

- `POST /api/auth/register`
- `POST /api/auth/verify?token=...`
- `POST /api/auth/resend-verification`
- `POST /api/auth/login`
- `GET /api/profile`
- `PUT /api/profile`
- `POST /api/profile/photos`
- `DELETE /api/profile/photos?url=...`
- `GET /api/discover`
- `POST /api/swipes`
- `GET /api/matches`
- `GET /api/matches/{matchId}/messages`
- `POST /api/matches/{matchId}/messages`

Request/response shapes, validation rules, and error format are in
[`docs/API_CONTRACT.md`](docs/API_CONTRACT.md). Profile routes require a JWT
returned by login. Profile photos use Cloudinary.

Verification emails are sent over Gmail SMTP from
`nxtdoor.onboarding@gmail.com` (`MAIL_USERNAME`). `MAIL_PASSWORD` must be a
Google app password: turn on 2-Step Verification for that account, then create
one under Google Account > Security > App passwords. The normal account password
won't work. Emails may land in spam. If `MAIL_PASSWORD` is blank or a send
fails, the backend logs the verification link instead. Copy that link from the
log into the browser to verify.

## CI

GitHub Actions runs the frontend lint, Vitest suite, and build on frontend
changes. It also runs the backend JUnit suite against `TEST_DATABASE_URL`, checks
that production and test database URLs differ, and builds the backend Docker
image. Configure `DATABASE_URL`, `TEST_DATABASE_URL`, and `JWT_SECRET` as
repository secrets before enabling the workflow on GitHub.
