# NxtDoor

NxtDoor is a web application for helping verified UNCC students find platonic
friendships through profiles, mutual interest, and messaging.

## Project Layout

- `backend/` Spring Boot REST API
- `frontend/` React application (to be initialized)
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

> Placeholder: initialize the Vite React TypeScript application here once the
> frontend track begins.

Planned setup:

```powershell
cd frontend
# npm install
# npm run dev
```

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
