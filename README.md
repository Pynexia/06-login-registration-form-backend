# Login & Registration Form Backend

Production-grade authentication API for a login/registration form, built with Express 5, PostgreSQL, Sequelize, bcrypt and HS256 JWT Bearer tokens.

Repository: `https://github.com/Pynexia/06-login-registration-form-backend`

## Overview

This backend handles user registration, login, current-session lookup, and self-or-admin user management. Unlike the cookie-based `02-login-system-backend`, this API returns a Bearer token in JSON (`token`, `tokenType: 'Bearer'`, `expiresIn`) so SPA/mobile form clients can store and send `Authorization: Bearer <token>` directly. No cookie parser or CSRF cookie flow is required.

## Skills Demonstrated

- Strict Zod request validation (`.strict()` schemas; role injection and unknown fields rejected with 422)
- Secure password hashing with bcrypt (salted, configurable cost 10–15, default 12)
- Strong password policy (8–128 chars, lowercase, uppercase, digit)
- Stateless HS256 JWTs with `iss`, `aud`, `sub`, `exp`, validated against the live user record on every request
- Generic authentication failures to avoid user enumeration
- Role-based access control (`user`, `admin`) and self-or-admin ownership checks
- Rate limiting (global API + stricter register/login limiter)
- Helmet/CSP, explicit CORS allowlist, Origin enforcement, hardened Docker runtime
- PostgreSQL persistence via Sequelize with UUID PKs and a unique email index
- Unit tests (`node --test`) and Docker Compose CI smoke tests

## Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js >= 20 (developed on Node 22), ES modules |
| HTTP | Express 5, helmet 8, cors 2, express-rate-limit 7 |
| Validation | Zod 4 |
| Auth | bcrypt 6, jsonwebtoken 9 (HS256) |
| Database | PostgreSQL 16, Sequelize 6, pg 8 |

## Security Details

- **Password storage**: bcrypt hashes only (`password_hash`); plaintext and hashes are never returned in responses. `toUserView()` builds an explicit safe projection.
- **Strong password policy**: 8–128 chars with at least one lowercase letter, one uppercase letter, and one digit.
- **JWT**: HS256 signed with `JWT_SECRET` (>= 32 chars), `issuer`, `audience`, `sub` (user UUID), `expiresIn` seconds (60–86400, default 3600). `requireAuth` verifies the signature/claims and reloads the user from PostgreSQL, so deleted or inactive accounts are rejected with `401 Invalid or expired token`.
- **Generic login errors**: unknown email, wrong password, and inactive accounts all return `401 Invalid email or password`; a dummy bcrypt comparison equalizes response timing for unknown/inactive emails.
- **Role injection prevention**: registration schemas are `.strict()` and always create users with `role: 'user'`; `role` in the request body yields 422.
- **Rate limiting**: `AUTH_RATE_LIMIT_MAX` (default 20) applies to `POST /auth/register` and `POST /auth/login`; `RATE_LIMIT_MAX` (default 300) applies to `/api`. `GET /auth/me` is not under the auth limiter.
- **Transport/headers**: `x-powered-by` disabled, Helmet CSP `default-src 'none'`, strict `application/json` body limit 32kb, explicit CORS allowlist (wildcard forbidden in production), POST/PATCH/DELETE Origin enforcement, `read_only` container root filesystem, non-root `app` user, `cap_drop: ALL`, `no-new-privileges`.

## Project Structure

```text
.
├── .env.example
├── .github/workflows/ci-cd.yml
├── Dockerfile
├── docker-compose.yml
├── scripts/ci-smoke.mjs
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/{env.js,database.js}
│   ├── models/{index.js,user.model.js}
│   ├── utils/{ApiError.js,asyncHandler.js,password.js,token.js}
│   ├── views/user.view.js
│   ├── validators/auth.validator.js
│   ├── middlewares/{auth.middleware.js,validate.middleware.js,requireJson.middleware.js,origin.middleware.js,notFound.middleware.js,error.middleware.js}
│   ├── services/{auth.service.js,user.service.js}
│   ├── controllers/{auth.controller.js,user.controller.js}
│   └── routes/{index.js,auth.routes.js,user.routes.js}
└── tests/{password.test.js,token.test.js,validators.test.js}
```

## Environment Variables

Copy `.env.example` to `.env` and replace the placeholder secrets.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | no | `development` | `development`, `test`, or `production` |
| `PORT` | no | `3005` | API listen port |
| `AUTH_FORM_PORT` | no | `3005` | Host port mapping in Docker Compose |
| `DB_HOST` | yes | — | PostgreSQL host |
| `DB_PORT` | no | `5432` | PostgreSQL port |
| `DB_NAME` | yes | — | Database name |
| `DB_USER` | yes | — | Database user |
| `DB_PASSWORD` | yes | — | Min 12 characters |
| `DB_SSL` | no | `false` | Enable TLS for PostgreSQL (Aiven/Render) |
| `DB_SSL_REJECT_UNAUTHORIZED` | no | `true` | Validate DB TLS certificate |
| `DB_POOL_MAX` | no | `10` | Sequelize connection pool max |
| `BCRYPT_ROUNDS` | no | `12` | Bcrypt cost, 10–15 |
| `JWT_SECRET` | yes | — | HS256 secret, min 32 characters; generate with `openssl rand -hex 32` |
| `JWT_EXPIRES_IN_SECONDS` | no | `3600` | Token lifetime, 60–86400 |
| `JWT_ISSUER` | no | `login-registration-api` | JWT `iss` claim |
| `JWT_AUDIENCE` | no | `login-registration-client` | JWT `aud` claim |
| `CORS_ORIGINS` | no | `http://localhost:3000` | Comma-separated allowlist; no `*` in production |
| `TRUST_PROXY` | no | `false` | Trust one reverse proxy hop (Render: `true`) |
| `RATE_LIMIT_WINDOW_MINUTES` | no | `15` | Rate limit window |
| `RATE_LIMIT_MAX` | no | `300` | Global `/api` max requests per window |
| `AUTH_RATE_LIMIT_MAX` | no | `20` | Register/login max requests per window (5–1000) |

## API Endpoints

Base URL: `/api/v1`. Errors use `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }` (details when applicable).

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | none | DB health (`200 { status: 'ok' }`, else `503 { status: 'unavailable' }`) |
| POST | `/auth/register` | none | Create user (`role: 'user'`) and return Bearer token |
| POST | `/auth/login` | none | Authenticate and return Bearer token |
| GET | `/auth/me` | Bearer | Current authenticated user |
| GET | `/users` | Bearer + admin | Paginated user list with optional `search` |
| GET | `/users/:id` | Bearer (self or admin) | Safe user view |
| PATCH | `/users/:id` | Bearer (self or admin) | Update `fullName` and/or `password` |
| DELETE | `/users/:id` | Bearer (self or admin) | Delete user (`204`, empty body) |

Safe user view shape:

```json
{
  "id": "uuid",
  "fullName": "Jane Doe",
  "email": "jane.doe@example.com",
  "role": "user",
  "isActive": true,
  "createdAt": "2026-01-01T00:00:00.000Z",
  "updatedAt": "2026-01-01T00:00:00.000Z"
}
```

### Register

```bash
curl -X POST http://localhost:3005/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"Jane Doe","email":"jane@example.com","password":"Str0ngPassword!23"}'
```

`201`:

```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "fullName": "Jane Doe", "email": "jane@example.com", "role": "user", "isActive": true, "createdAt": "...", "updatedAt": "..." },
    "token": "<hs256-jwt>",
    "tokenType": "Bearer",
    "expiresIn": 3600
  }
}
```

Conflicts return `409 Email already registered`; invalid bodies (including `role` injection or weak passwords) return `422 Validation failed`.

### Login

```bash
curl -X POST http://localhost:3005/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"jane@example.com","password":"Str0ngPassword!23"}'
```

`200` returns the same `data` shape as register. Invalid credentials return `401 Invalid email or password`.

### Authenticated Requests

```bash
curl http://localhost:3005/api/v1/auth/me -H 'Authorization: Bearer <token>'
curl 'http://localhost:3005/api/v1/users?page=1&limit=20&search=jane' -H 'Authorization: Bearer <admin-token>'
curl -X PATCH http://localhost:3005/api/v1/users/<uuid> -H 'Authorization: Bearer <token>' -H 'Content-Type: application/json' -d '{"fullName":"Jane Smith"}'
curl -X DELETE http://localhost:3005/api/v1/users/<uuid> -H 'Authorization: Bearer <token>'
```

`GET /users` returns `{ success: true, data: [...], meta: { total, page, limit, pages } }`. Non-admins get `403 Admin access required`; accessing another user's record gets `403 Access denied`.

## Local Development

Requires Node >= 20 and PostgreSQL 16.

```powershell
Copy-Item .env.example .env
# Edit .env with real DB_PASSWORD and JWT_SECRET
npm install
npm run dev
```

The server calls `sequelize.authenticate()`, `sequelize.sync()`, then listens on `PORT` (default 3005), with graceful SIGINT/SIGTERM shutdown.

## Docker

```powershell
Copy-Item .env.example .env
# Set DB_PASSWORD (>=12) and JWT_SECRET (>=32) in .env
docker compose up --build -d
docker compose logs -f api
```

API is exposed on `http://localhost:${AUTH_FORM_PORT:-3005}` and maps to container port 3000. Healthcheck uses `GET /health`.

## Tests

```powershell
npm test                              # offline unit tests, no DB or .env required
npm audit --omit=dev --audit-level=high
API_URL=http://localhost:3005 node scripts/ci-smoke.mjs   # against a running stack
```

Unit tests cover password hashing/verification, JWT signing/verification/expiry, Bearer header parsing, and all strict Zod validators without importing `env.js`.

CI (`.github/workflows/ci-cd.yml`) runs test + audit, a Docker Compose integration smoke test with generated secrets, and GHCR image build/push on main.

## Render Deployment Notes

1. Create a **Docker Web Service** from this repository (Dockerfile at root); Render supplies `PORT` automatically (the container listens on 3000 by default via `PORT=3000` in Compose; set `PORT` to Render's value or use the auto-injected `PORT`).
2. Provision PostgreSQL (e.g. Render PostgreSQL or Aiven) and set:
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (>= 12 chars)
   - `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true` for managed TLS databases
3. Generate a strong `JWT_SECRET` (e.g. `openssl rand -hex 32`) and set `JWT_EXPIRES_IN_SECONDS`, `BCRYPT_ROUNDS`.
4. Set `CORS_ORIGINS` to the exact frontend origin(s), e.g. `https://your-app.onrender.com` (never `*` in production), and `TRUST_PROXY=true`.
5. Render health check path: `/health`. Startup: `npm start` (`node src/server.js`).
