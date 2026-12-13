# Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Node.js**, **TypeScript**, **Express 5**, **PostgreSQL**, **Prisma 7**, **React**, **Vite**, and **Tailwind CSS**. Users can register, log in, browse and search upcoming events, book tickets, and cancel their own bookings, while administrators can create, update, delete, and add seats to events.

The project was developed using **Test-Driven Development (TDD)** following a strict Red–Green–Refactor workflow across a layered backend architecture (domain, application, infrastructure, HTTP) and a React single-page application.

---

## Table of Contents

- [Features](#features)
- [API Endpoints](#api-endpoints)
- [Data Model](#data-model)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Testing & Test Coverage](#testing--test-coverage)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)
- [Key Design Decisions & Known Limitations](#key-design-decisions--known-limitations)
- [Deployment](#deployment)
- [License](#license)

---

## Features

- **User Registration & Login**: Public registration creates `USER` accounts with bcrypt-hashed passwords and normalized (trimmed, lowercased) email addresses. Login issues a signed JWT (`JWT_EXPIRES_IN`, default `8h`) containing only the user ID (`sub`) and `role`.
- **Event Listing & Search/Filtering**: Authenticated users can list upcoming events ordered by start time or search with combined filters (`name` and `venue` case-insensitive partial match, `category`, `startsFrom`/`startsTo` date range, and `minPricePaise`/`maxPricePaise` price range).
- **Ticket Booking & Cancellation**:
  - Users can book `1 ≤ tickets ≤ seatsAvailable` for upcoming events before their start time.
  - Each booking records a snapshot of `totalPricePaise` (`ticketPricePaise × tickets`), `bookedAt`, and status `CONFIRMED`.
  - Seat reservation uses an atomic conditional update inside a database transaction (`seatsAvailable >= tickets`) to prevent overselling under concurrent requests.
  - Only the booking owner can cancel a `CONFIRMED` booking before the event starts, which atomically transitions the status to `CANCELLED` and restores the tickets to `seatsAvailable`.
- **Admin Event Management**: Administrators can create, update, and delete events, as well as add seats to upcoming events.
- **Seat Management**: Seat counts are validated as non-negative integers in the domain, updated atomically in transactions, and protected at the database level by a `CHECK ("seatsAvailable" >= 0)` constraint.
- **Authentication & Role-Based Authorization**:
  - `requireAuth` middleware validates Bearer JWTs (`401` on missing, invalid, or expired tokens).
  - `requireAdmin` middleware restricts event management routes to `ADMIN` users (`403` otherwise).
  - Ownership checks restrict booking cancellation to the user who created the booking (`403 NotBookingOwner`).
- **Domain & Data Rules**:
  - Event codes are trimmed, uppercased, and enforced unique across all events (`409 DuplicateEventCode`).
  - Events that have already started are frozen for updates and seat additions (`409 EventAlreadyStarted`).
  - Events with any existing bookings (`CONFIRMED` or `CANCELLED`) cannot be deleted (`409 EventHasBookings`).
  - Monetary values are stored as `DECIMAL(12, 2)` in PostgreSQL and represented as integer paise (`INR`) in the domain and API.
  - Timestamps are stored and transmitted in UTC (`timestamptz` / ISO 8601), with the frontend displaying and accepting times in `Asia/Kolkata` (IST).

---

## API Endpoints

All routes are mounted under `/api`. Errors follow the standard shape `{ "error": { "code": "...", "message": "..." } }`, with an additional `details` array for Zod `VALIDATION_ERROR` (`400`) responses.

| Method | Path | Access | Success Status | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `201 Created` | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | `200 OK` | Authenticate and receive a JWT and user profile |
| `GET` | `/api/events` | Authenticated (`USER` / `ADMIN`) | `200 OK` | List upcoming events ordered by start time |
| `GET` | `/api/events/search` | Authenticated (`USER` / `ADMIN`) | `200 OK` | Search upcoming events by name, venue, category, date range, and price range |
| `POST` | `/api/events` | Admin (`ADMIN`) | `201 Created` | Create a new upcoming event |
| `PUT` | `/api/events/:id` | Admin (`ADMIN`) | `200 OK` | Update an upcoming event's details |
| `DELETE` | `/api/events/:id` | Admin (`ADMIN`) | `204 No Content` | Delete an event that has no bookings |
| `POST` | `/api/events/:id/add-seats` | Admin (`ADMIN`) | `200 OK` | Add seats to an upcoming event |
| `POST` | `/api/events/:id/book` | Authenticated (`USER` / `ADMIN`) | `201 Created` | Book tickets for an upcoming event |
| `GET` | `/api/bookings/me` | Authenticated (`USER` / `ADMIN`) | `200 OK` | List the authenticated user's bookings (newest first) with event summary |
| `POST` | `/api/bookings/:id/cancel` | Authenticated (Booking owner only) | `200 OK` | Cancel a confirmed booking before the event starts |

---

## Data Model

Defined in [backend/prisma/schema.prisma](backend/prisma/schema.prisma) and initialized via [migration.sql](backend/prisma/migrations/20261212165610_init/migration.sql):

### Enums
- `Role`: `USER`, `ADMIN`
- `Category`: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`
- `BookingStatus`: `CONFIRMED`, `CANCELLED`

### Models

| Model | Fields | Relationships, Constraints & Indexes |
|---|---|---|
| `User` | `id` (PK), `name`, `email`, `passwordHash`, `role` (default `USER`), `createdAt`, `updatedAt` | Unique index on `email` (`User_email_key`); `1:N` relation to `Booking` |
| `Event` | `id` (PK), `code`, `name`, `venue`, `category`, `startsAt`, `ticketPrice` (`DECIMAL(12,2)`), `seatsAvailable`, `createdAt`, `updatedAt` | Unique index on `code` (`Event_code_key`); index on `startsAt` (`Event_startsAt_idx`); `CHECK ("seatsAvailable" >= 0)`; `1:N` relation to `Booking` |
| `Booking` | `id` (PK), `userId` (FK), `eventId` (FK), `tickets`, `totalPrice` (`DECIMAL(12,2)`), `status`, `bookedAt` | Foreign keys to `User` and `Event` with `onDelete: Restrict`; indexes on `userId` (`Booking_userId_idx`) and `eventId` (`Booking_eventId_idx`) |

---

## Tech Stack

### Backend (`backend/package.json`)
- **Runtime & Framework**: Node.js, TypeScript (`^7.0.2`), Express (`^5.3.0`)
- **Database & ORM**: PostgreSQL, Prisma (`^7.10.1`), `@prisma/client` (`^7.10.1`), `@prisma/adapter-pg` (`^7.10.1`), `pg` (`^8.23.1`)
- **Authentication & Validation**: `jsonwebtoken` (`^9.0.3`), `bcrypt` (`^6.0.0`), `zod` (`^4.6.7`)
- **Testing**: Vitest (`^5.1.2`), Supertest (`^7.3.2`), `@vitest/coverage-v8` (`^5.1.2`)

### Frontend (`frontend/package.json`)
- **Framework & Routing**: React (`^19.3.1`), React DOM (`^19.3.1`), React Router (`^8.5.4`)
- **Build & Styling**: Vite (`^8.4.0`), `@vitejs/plugin-react` (`^6.3.0`), Tailwind CSS (`^4.3.5`), `@tailwindcss/vite` (`^4.3.5`), TypeScript (`~7.0.2`)
- **Testing**: Vitest (`^5.1.2`), React Testing Library (`^16.3.3`), `@testing-library/dom` (`^10.4.2`), `jsdom` (`^31.2.0`), `@vitest/coverage-v8` (`^5.1.2`)

---

## Project Structure

```text
Event-Ticket-Booking-System/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261212165610_init/migration.sql
│   │   │   └── migration_lock.toml
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── application/
│   │   │   ├── services/            # auth-service.ts, booking-service.ts, event-service.ts
│   │   │   ├── booking-repository.ts
│   │   │   ├── clock.ts
│   │   │   ├── errors.ts
│   │   │   ├── event-repository.ts
│   │   │   ├── password-hasher.ts
│   │   │   ├── token-service.ts
│   │   │   └── user-repository.ts
│   │   ├── domain/                  # booking.ts, event.ts, errors.ts
│   │   ├── http/
│   │   │   ├── controllers/         # auth-controller.ts, booking-controller.ts, event-controller.ts
│   │   │   ├── middleware/          # error-handler.ts, require-admin.ts, require-auth.ts
│   │   │   ├── routes/              # auth-routes.ts, booking-routes.ts, event-routes.ts
│   │   │   └── schemas/             # auth-schemas.ts, booking-schemas.ts, event-schemas.ts
│   │   ├── infrastructure/
│   │   │   ├── auth/                # bcrypt-password-hasher.ts, jwt-token-service.ts
│   │   │   ├── prisma/              # prisma-client.ts, mappers.ts, prisma-*-repository.ts, prisma-errors.ts, seed.ts
│   │   │   └── system-clock.ts
│   │   ├── app.ts
│   │   ├── config.ts
│   │   ├── container.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── api/http/                # Supertest API test suites
│   │   ├── integration/infrastructure/ # PostgreSQL repository, auth, and seed tests
│   │   ├── support/                 # Builders, fixed clock, in-memory fakes, contract tests, DB reset
│   │   └── unit/                    # Domain and application service unit tests
│   ├── .env.example
│   ├── .env.test.example
│   ├── package.json
│   ├── prisma.config.ts
│   ├── tsconfig.build.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/                     # client.ts, auth-api.ts, events-api.ts, bookings-api.ts (+ tests)
│   │   ├── auth/                    # AuthContext.tsx, RequireAuth.tsx (+ tests)
│   │   ├── components/
│   │   │   ├── admin/               # EventForm.tsx (+ test), AddSeatsForm.tsx
│   │   │   ├── bookings/            # BookingCard.tsx (+ test)
│   │   │   ├── events/              # EventCard.tsx, EventFilters.tsx, BookTicketsForm.tsx (+ tests)
│   │   │   ├── layout/              # Header.tsx, Layout.tsx
│   │   │   └── ui/                  # Button.tsx, ErrorMessage.tsx, TextField.tsx
│   │   ├── lib/                     # date-time.ts, money.ts (+ tests)
│   │   ├── pages/                   # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminEventsPage, NotFoundPage
│   │   ├── types/                   # api.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   ├── main.tsx
│   │   └── test-setup.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── docs/
│   ├── adr/                         # ADRs 001–005
│   ├── screenshots/                 # Application UI screenshots
│   └── assumptions.md               # Requirements, assumptions, and workflows
├── prompts/                         # Unedited AI chat history directory
├── CLAUDE.md
├── primary_rules.md
├── PROMPTS.md                       # Supplementary AI usage decision log
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** (with built-in `--env-file` support)
- **npm**
- **PostgreSQL** (local instance with separate development and test databases)

### Clone the Repository

```bash
git clone https://github.com/Deep-Kotak/Event-Ticket-Booking-System.git
cd Event-Ticket-Booking-System
```

`backend/` and `frontend/` are independent applications with separate `package.json` files and must be installed and run from their respective directories.

---

## Backend Setup

1. **Install dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Configure development environment**:
   Copy `backend/.env.example` to `backend/.env` and fill in your local PostgreSQL connection string, a strong `JWT_SECRET`, and seed credentials:
   ```bash
   cp .env.example .env
   ```
   Variables defined in `.env.example`:
   - `DATABASE_URL` — PostgreSQL connection string for the development database
   - `JWT_SECRET` — secret key for signing JWTs
   - `JWT_EXPIRES_IN` — token expiry (default `8h`)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — initial admin account for seeding
   - `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `DEMO_USER_NAME` — demo user account for seeding
   - `PORT` — HTTP server port (default `3000`)

3. **Generate Prisma client, run migrations, and seed the database**:
   ```bash
   npm run prisma:generate
   npm run db:migrate
   npm run db:seed
   ```
   The seed script (`backend/prisma/seed.ts`) is idempotent: it creates the configured admin account, demo user account, and 6 upcoming sample events across all four categories (including one sold-out event) only if they do not already exist.

4. **Configure test database environment**:
   Copy `backend/.env.test.example` to `backend/.env.test` and configure a dedicated test database:
   ```bash
   cp .env.test.example .env.test
   ```
   Variables defined in `.env.test.example`:
   - `DATABASE_URL` — PostgreSQL connection string for the test database
   - `TEST_DATABASE_NAME` — exact name of the test database (must end with `_test`; the test reset helper refuses to truncate any other database)
   - `JWT_SECRET`, `JWT_EXPIRES_IN`

   Apply migrations to the test database:
   ```bash
   npm run db:migrate:test
   ```

5. **Run in development or production mode**:
   - `npm run dev` — compile TypeScript (`tsconfig.build.json`) and start the server
   - `npm run build` — compile TypeScript into `dist/`
   - `npm start` — start the compiled server (`node --env-file-if-exists=.env dist/src/server.js`)
   - `npm run typecheck` — run `tsc --noEmit`

---

## Frontend Setup

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **API configuration**:
   The frontend requires no `.env` file. All requests in [frontend/src/api/client.ts](frontend/src/api/client.ts) target relative `/api` paths, and [frontend/vite.config.ts](frontend/vite.config.ts) proxies `/api` requests to `http://localhost:3000` during local development.

3. **Run development, build, and preview commands**:
   - `npm run dev` — start the Vite development server
   - `npm run build` — type-check (`tsc -b`) and build for production
   - `npm run preview` — preview the production build locally

---

## Testing & Test Coverage

### Test Commands

From `backend/`:
- `npm run test:unit` — run fast unit tests (no database required)
- `npm run test:db` — migrate the test database and run integration and Supertest API tests
- `npm test` — run unit tests followed by database tests
- `npm run test:coverage` — run all backend tests with v8 coverage

From `frontend/`:
- `npm test` — run React Testing Library tests once in `jsdom`
- `npm run test:coverage` — run frontend tests with v8 coverage

### Observed Test & Coverage Results

| Suite | Files | Passed | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend Unit (`test:unit`) | 6 | 85 | — | — | — | — |
| Backend DB (`test:db`) | 12 | 83 | — | — | — | — |
| Backend Total / Coverage (`test:coverage`) | 18 | 168 | 96.1% | 89.56% | 98.33% | 96.09% |
| Frontend (`test` / `test:coverage`) | 13 | 38 | 78.27% | 73.07% | 85.88% | 78.21% |

---

## Screenshots

| Page | Screenshot |
|---|---|
| Login | ![Login Page](docs/screenshots/login.png) |
| Register | ![Register Page](docs/screenshots/register.png) |
| Events | ![Events Page](docs/screenshots/events.png) |
| My Bookings | ![My Bookings Page](docs/screenshots/bookings.png) |
| Admin Events | ![Admin Events Page](docs/screenshots/admin-events.png) |

---

## My AI Usage

AI tools were used throughout the project under the working agreement in [primary_rules.md](primary_rules.md) and [ADR 005](docs/adr/005-testing-and-workflow.md):

- **Claude Chat**: Used for planning, requirements clarification ([docs/assumptions.md](docs/assumptions.md)), and authoring Architecture Decision Records ([docs/adr/001-technology-stack.md](docs/adr/001-technology-stack.md) through [005](docs/adr/005-testing-and-workflow.md)).
- **Claude Code**: Used to implement backend **Modules 0–9** (project/test setup, `Event` and `Booking` domain entities, auth, event management, browsing, ticket booking, cancellation, and seed script) following strict Red–Green–Refactor TDD on feature branches.
- **Google Antigravity**: Used to implement frontend **Modules 10–11** (frontend foundation, auth context/guards, events/bookings/admin UI) and update this root `README.md` documentation.
- **Records**:
  - [PROMPTS.md](PROMPTS.md) maintains a supplementary decision and prompt log covering Modules 0–11.
  - `prompts/` is the designated directory for raw, unedited AI chat session exports (currently containing `.gitkeep` pending final session exports).

### Personal Reflection

<!-- TODO: Replace this placeholder with your own personal reflection on how AI tools affected your workflow, what worked well, and what required manual review or correction. -->

---

## Key Design Decisions & Known Limitations

### Architecture & Design Decisions
- **Layered Backend ([ADR 002](docs/adr/002-architecture.md))**: `domain/` is framework-independent, `application/` defines repository and service interfaces (`Clock`, `PasswordHasher`, `TokenService`), `infrastructure/` implements them with Prisma 7, bcrypt, and JWT, and `http/` handles Zod validation, auth middleware, and error mapping.
- **Exact Money & Time ([ADR 003](docs/adr/003-database-schema.md))**: Money is stored as `NUMERIC(12, 2)` in PostgreSQL and handled as integer paise in code and API responses; timestamps are UTC in the database and API, and converted to `Asia/Kolkata` in the frontend.
- **Concurrency Safety ([ADR 002](docs/adr/002-architecture.md), [ADR 003](docs/adr/003-database-schema.md))**: Booking seat deductions and cancellation seat restorations execute as conditional atomic updates inside `prisma.$transaction`, backed by `CHECK ("seatsAvailable" >= 0)` and `onDelete: Restrict` foreign keys.

### Known Limitations ([docs/assumptions.md](docs/assumptions.md), [ADR 001](docs/adr/001-technology-stack.md))
- **Admin Past Events**: The admin events page uses `GET /api/events`, which returns upcoming events only, so past events cannot be edited or deleted from the UI.
- **Stateless JWTs**: Logging out clears the token from frontend `localStorage`, but the JWT remains valid until its configured expiry (`JWT_EXPIRES_IN`).
- **No Per-User Ticket Cap**: There is no per-user limit on total tickets across bookings beyond `seatsAvailable`.
- **Render Cold Starts**: Render's free tier sleeps after 15 minutes of idle time, which can cause a slow initial request.

---

## Deployment

- **Backend (Render)**: Deployed and reported **Live**.
- **Frontend (Vercel)**: Deployment is **pending**.
- **Verification Status**: The full end-to-end production workflow and production database seeding have not yet been verified.

---

## License

This repository does not currently include a `LICENSE` file.
