# API Contract

All routes are under `/api` (the frontend's `VITE_API_BASE_URL`). Bodies are JSON unless noted.
Routes marked 🔒 need `Authorization: Bearer <token>` from login.

## Errors

Every error response has the same shape. `message` is written for end users, so the frontend can show it as-is:

```json
{ "status": 403, "error": "Forbidden", "message": "Please verify your email before logging in" }
```

| Status | Meaning |
|---|---|
| 400 | Invalid input (`message` says which field and why) |
| 401 | 🔒 route called without a valid, unexpired JWT: sign the user out |
| 403 | Login with the right password on an unverified account |
| 404 | Resource doesn't exist (e.g. the user hasn't created a profile yet) |
| 409 | Email already registered |
| 413 | Photo larger than 10 MB |
| 502 | Photo storage (Cloudinary) failed: safe to retry |

## Auth

| Route | Body | Success |
|---|---|---|
| `POST /auth/register` | `{ email, password }` | `201 { message }`, sends the verification email |
| `POST /auth/verify?token=…` | none | `200 { message }` |
| `POST /auth/resend-verification` | `{ email }` | `200 { message }`, same response whether or not the account exists |
| `POST /auth/login` | `{ email, password }` | `200 { token, email }` |

- Email must end in `@charlotte.edu` (case-insensitive) for register and login, otherwise `400`.
- Password: 8–100 characters.
- The verification email links to the frontend at `/verify?token=…`. That page calls `POST /auth/verify`. Tokens are single-use and expire after 24 hours.
- Login errors: `401 "Incorrect email or password"` (unknown email or wrong password), `403 "Please verify your email before logging in"` (right password, unverified).

### JWT

HS256-signed. Payload: `sub` (the user's email), `iat`, `exp`. Expires 24 hours after login (`JWT_EXPIRATION`). The frontend stores it in `localStorage` and signs the user out when `exp` passes or any 🔒 route returns `401`.

## Profile 🔒

All profile routes act on the signed-in user's own profile.

| Route | Body | Success |
|---|---|---|
| `GET /profile` | none | `200 Profile`, or `404` if not created yet |
| `PUT /profile` | `{ name, bio?, interests? }` | `200 Profile`, creates or replaces |
| `POST /profile/photos` | `multipart/form-data`, field `photo` | `200 Profile` |
| `DELETE /profile/photos?url=…` | none | `200 Profile` |

```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "Sam",
  "bio": "Hi!",
  "interests": ["Hiking", "Chess"],
  "photoUrls": ["https://res.cloudinary.com/…"]
}
```

- `name` is required, 1–100 characters. `bio` is optional, up to 500 characters.
- `interests`: up to 10 free-text tags, 1–50 characters each. Duplicates (ignoring case and surrounding spaces) are dropped and the first spelling is kept.
- Photos: images only, up to 10 MB, up to 6 per profile. `photoUrls` keeps upload order, so `photoUrls[0]` is the main photo.
- The profile must exist (`PUT /profile`) before photos can be uploaded, otherwise `404`.
