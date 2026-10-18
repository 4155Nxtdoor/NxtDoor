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
| 403 | Login with the right password on an unverified account, or discovering/swiping without a complete profile |
| 404 | Resource doesn't exist (e.g. the user hasn't created a profile yet, or a match you're not part of) |
| 409 | Email already registered, or already swiped on that profile |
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

## Swiping and matches 🔒

| Route | Body | Success |
|---|---|---|
| `GET /discover` | none | `200 Profile` (the next person to swipe on), or `204` with no body when there's nobody left |
| `POST /swipes` | `{ targetUserId, liked }` | `201 SwipeResult` |
| `GET /matches` | none | `200 Match[]`, newest first |

```jsonc
// SwipeResult — `match` is null unless this swipe completed a mutual "yes"
{ "matched": true, "match": { "matchId": "uuid", "matchedAt": "2026-10-15T20:19:14Z", "profile": { /* Profile */ } } }

// Match — `profile` is always the *other* person's
{ "matchId": "uuid", "matchedAt": "2026-10-15T20:19:14Z", "profile": { /* Profile */ } }
```

- `targetUserId` is the `userId` from the discovered profile. `liked` is `true` for yes, `false` for no.
- A profile is **complete** once it has at least one photo (the same rule as the profile page's "Profile ready" badge).
- Discovery is random and only includes verified users with a complete profile. It never returns yourself or anyone you've already swiped on, so each person is shown at most once.
- You need your own complete profile before `GET /discover` or `POST /swipes` work, otherwise `403` with `"Create your profile before swiping"` (no profile) or `"Add at least one photo to your profile before swiping"` (no photo).
- Swipe errors: swiping on yourself → `400`; unknown, unverified, or photo-less user → `404`; swiping on the same person again → `409`.
- When both users say yes, exactly one match is created, even if they swipe at the same moment. Show the "It's a Match!" moment when `matched` is `true`.

## Messages 🔒

| Route | Body | Success |
|---|---|---|
| `GET /matches/{matchId}/messages` | none | `200 Message[]`, the full conversation, oldest first |
| `POST /matches/{matchId}/messages` | `{ body }` | `201 Message` |

```json
{
  "id": "uuid",
  "matchId": "uuid",
  "senderId": "uuid",
  "body": "Want to go climbing Saturday?",
  "sentAt": "2026-10-18T01:52:04Z",
  "mine": true
}
```

- `matchId` comes from `GET /matches`. `mine` is `true` for messages the signed-in user sent, for aligning chat bubbles.
- While a chat is open, poll `GET /matches/{matchId}/messages` every **3 seconds** (`refetchInterval: 3000`). There's no pagination: each poll returns the whole conversation.
- `body` is 1–1000 characters. Surrounding whitespace is trimmed; a blank message → `400`.
- Only the two users in the match can read or send. Anyone else, or an unknown match → `404 "Match not found"`.
