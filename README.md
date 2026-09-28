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

The test profile uses `TEST_DATABASE_URL` exclusively. The application fails
fast if `DATABASE_URL` and `TEST_DATABASE_URL` are missing or equal. Integration
tests clear the test database tables after each test; never point
`TEST_DATABASE_URL` at the production database.

Run the backend locally:

```powershell
cd backend
mvn spring-boot:run
```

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
- `POST /api/auth/login`
- `GET /api/profile`
- `PUT /api/profile`
- `POST /api/profile/photos`

Profile routes require a JWT returned by login. Profile photos use Cloudinary.
Verification email delivery is currently represented by a service stub that
logs the token; a transactional email provider still needs to be connected.

## CI

GitHub Actions runs the backend JUnit suite against `TEST_DATABASE_URL`, checks
that production and test database URLs differ, and builds the backend Docker
image. Configure `DATABASE_URL`, `TEST_DATABASE_URL`, and `JWT_SECRET` as
repository secrets before enabling the workflow on GitHub.
