# ADR 004: Project Structure and Naming

Status: Accepted
Date: 2026-12-12

## Context

The folder layout should mirror the architecture in ADR 002, make the test pyramid visible, keep the frontend easy to navigate, and be named consistently so reviewers never wonder why two similar things differ.

## Decision 4.1: Top-level layout

One repository with independent `backend/` and `frontend/` apps, each with its own `package.json`. No root `package.json`. Each app installs, tests and deploys on its own (Render uses `backend/`, Vercel uses `frontend/`).

```
event-ticket-booking/
├── backend/
├── frontend/
├── docs/
│   ├── adr/
│   ├── assumptions.md
│   └── screenshots/
├── prompts/                Raw, unedited AI chat exports (assignment requirement)
├── .claude/skills/
│   ├── event-ticket-booking-clean-code/
│   └── prompt-log/
├── CLAUDE.md               Project guide loaded by Claude Code; points to primary_rules.md
├── primary_rules.md        Working agreement for AI-assisted development
├── PROMPTS.md              Supplementary AI usage decision log (raw history lives in prompts/)
├── .gitignore
└── README.md
```

The frontend keeps its own small set of API types instead of a shared package.

## Decision 4.2: Backend structure (layer first)

```
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── domain/
│   │   ├── event.ts
│   │   ├── booking.ts
│   │   └── errors.ts
│   ├── application/
│   │   ├── services/          auth-service.ts, event-service.ts, booking-service.ts
│   │   ├── repositories/      user-repository.ts, event-repository.ts, booking-repository.ts
│   │   ├── clock.ts
│   │   ├── password-hasher.ts
│   │   ├── token-service.ts
│   │   └── errors.ts
│   ├── infrastructure/
│   │   ├── prisma/            prisma-client.ts, prisma-*-repository.ts, mappers.ts, prisma-errors.ts
│   │   ├── auth/              bcrypt-password-hasher.ts, jwt-token-service.ts
│   │   └── system-clock.ts
│   ├── http/
│   │   ├── routes/            auth-routes.ts, event-routes.ts, booking-routes.ts
│   │   ├── controllers/       auth-controller.ts, event-controller.ts, booking-controller.ts
│   │   ├── middleware/        require-auth.ts, require-admin.ts, error-handler.ts
│   │   └── schemas/           auth-schemas.ts, event-schemas.ts, booking-schemas.ts
│   ├── config.ts              Validates environment variables at startup
│   ├── container.ts           Composition root
│   ├── app.ts                 Builds the Express app (used by Supertest)
│   └── server.ts              Starts listening
├── tests/                     See Decision 4.3
├── generated/                 Prisma 7 client output (gitignored)
├── prisma.config.ts
├── tsconfig.json
├── vitest.config.ts
├── .env.example            Development variables (committed, placeholder values)
├── .env.test.example       Test database variables (committed, placeholder values)
└── package.json
```

`PasswordHasher` and `TokenService` are interfaces in `application/`, implemented with bcrypt and jsonwebtoken in `infrastructure/auth/`.

## Decision 4.3: Test locations

Backend tests are in a separate `tests/` folder grouped by type, mirroring `src/` paths:

```
backend/tests/
├── unit/
│   ├── domain/
│   └── application/
├── integration/
│   └── infrastructure/
├── api/
│   └── http/
└── support/        In-memory fake repositories, fixed clock, fake hasher and token service, test database reset
```

Each type runs with one Vitest command and a folder path. Fakes never ship in `src/`.

Frontend tests sit next to the component or module they test (`EventCard.test.tsx`).

Detailed test strategy is in ADR 005.

## Decision 4.4: Frontend structure

```
frontend/
├── src/
│   ├── pages/              LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminEventsPage, NotFoundPage
│   ├── components/
│   │   ├── events/         EventCard, EventFilters, BookTicketsForm
│   │   ├── bookings/       BookingCard
│   │   ├── admin/          EventForm, AddSeatsForm
│   │   ├── layout/         Header, Layout
│   │   └── ui/             Button, TextField, ErrorMessage
│   ├── auth/               AuthContext, RequireAuth
│   ├── api/                client.ts, auth-api.ts, events-api.ts, bookings-api.ts
│   ├── lib/                date-time.ts, money.ts
│   ├── types/              api.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

The frontend needs no environment file: it calls the relative path `/api`, which the Vite dev proxy forwards locally and Vercel rewrites forward in production.

| Path | Page | Access |
|---|---|---|
| `/login`, `/register` | Login, Register | Everyone |
| `/` | Events | Logged in |
| `/bookings` | My Bookings | Logged in |
| `/admin/events` | Admin Events | Admin only |
| anything else | Not Found | Everyone |

Only `api/` calls `fetch`. Only `AuthContext` touches `localStorage`.

## Decision 4.5: Naming conventions

| Kind | Convention | Example |
|---|---|---|
| Backend files | kebab-case | `booking-service.ts` |
| React component files | PascalCase | `EventCard.tsx` |
| Other frontend files | kebab-case | `events-api.ts` |
| Test files | Name of the file tested plus `.test` | `event.test.ts` |
| Classes, types, interfaces | PascalCase, no `I` prefix | `EventRepository` |
| Implementations | Technology plus interface name | `PrismaEventRepository`, `JwtTokenService` |
| Test fakes | Purpose plus interface name | `InMemoryEventRepository`, `FixedClock` |
| Functions | camelCase verbs | `createBooking` |
| Booleans | `is`, `has`, `can` prefix | `canBeCancelled` |
| Constants | UPPER_SNAKE_CASE for fixed module values | `APP_TIME_ZONE` |
| Union values, error codes | UPPER_SNAKE_CASE | `CONFIRMED`, `INSUFFICIENT_SEATS` |
| Base error and frontend error type | Fixed names | `DomainError`, `ApiError` |
| Specific errors | No `Error` suffix | `InsufficientSeats`, `EventHasBookings` |
| Money and time | `Paise` and `At` suffixes | `ticketPricePaise`, `startsAt` |
| API JSON | camelCase; URL paths exactly as the PDF | |

## Consequences

- The structure matches the architecture, so layer violations are easy to spot.
- Each test type runs on its own, keeping the TDD loop fast.
- File names may change slightly during TDD refactoring, following the same conventions.

## Alternatives considered

| Alternative | Why not |
|---|---|
| npm workspaces | Shared lockfile and deploy configuration problems |
| Shared types package | Build linking overhead for about five types |
| Feature-first backend | Layers harder to see; does not match the skill's folder rules |
| Tests next to backend code | Mixes fast and database tests; no home for fakes |
| Flat frontend `components/` | Unrelated components mixed together |
| Admin controls inline on event cards | Role checks inside user-facing components |
