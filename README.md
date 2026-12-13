# Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Node.js**, **TypeScript**, **Express 5**, **PostgreSQL**, **Prisma 7**, **React**, **Vite**, and **Tailwind CSS**, developed using **Test-Driven Development (TDD)**.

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
- [Testing](#testing)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)
- [Key Design Decisions & Known Limitations](#key-design-decisions--known-limitations)
- [Deployment](#deployment)
- [License](#license)

---

## Features

- **User Authentication** – Register (`USER` role) and log in with bcrypt-hashed passwords and JWT authentication.
- **Event Browsing** – List upcoming events and filter by name, venue, category, date range, and price range.
- **Ticket Booking** – Book `1` to `seatsAvailable` tickets for upcoming events with atomic seat reservation and price snapshots.
- **Booking Cancellation** – Cancel your own `CONFIRMED` bookings before the event starts and automatically restore seats.
- **Admin Management** – Create, update, delete events, and add seats to upcoming events.
- **Role-Based Access** – Separate `USER` and `ADMIN` permissions enforced by backend middleware and ownership checks.
- **Business & Integrity Rules** – Unique uppercase event codes, frozen started events, no deletion of events with bookings, `seatsAvailable >= 0` database check constraint, integer paise (`INR`) in the API, and UTC timestamps converted to `Asia/Kolkata` in the UI.

---

## API Endpoints

All routes are mounted under `/api`. Errors return `{ "error": { "code": "...", "message": "..." } }`, with `details` included for `400 VALIDATION_ERROR` responses.

| Method | Path | Access | Success | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `201` | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | `200` | Authenticate and receive a JWT and user profile |
| `GET` | `/api/events` | Authenticated | `200` | List upcoming events ordered by start time |
| `GET` | `/api/events/search` | Authenticated | `200` | Search upcoming events with filters |
| `POST` | `/api/events` | Admin | `201` | Create a new upcoming event |
| `PUT` | `/api/events/:id` | Admin | `200` | Update an upcoming event |
| `DELETE` | `/api/events/:id` | Admin | `204` | Delete an event with no bookings |
| `POST` | `/api/events/:id/add-seats` | Admin | `200` | Add seats to an upcoming event |
| `POST` | `/api/events/:id/book` | Authenticated | `201` | Book tickets for an upcoming event |
| `GET` | `/api/bookings/me` | Authenticated | `200` | List the current user's bookings (newest first) |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | `200` | Cancel a confirmed booking before start |

---

## Data Model

Defined in [backend/prisma/schema.prisma](backend/prisma/schema.prisma) and initialized in [migration.sql](backend/prisma/migrations/20261212165610_init/migration.sql):

- **Enums**: `Role` (`USER`, `ADMIN`), `Category` (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), `BookingStatus` (`CONFIRMED`, `CANCELLED`).
- **User**: `id`, `name`, `email` (unique), `passwordHash`, `role`, `createdAt`, `updatedAt`. One-to-many with `Booking`.
- **Event**: `id`, `code` (unique), `name`, `venue`, `category`, `startsAt` (indexed), `ticketPrice` (`DECIMAL(12,2)`), `seatsAvailable` (`CHECK >= 0`), `createdAt`, `updatedAt`. One-to-many with `Booking`.
- **Booking**: `id`, `userId` (indexed FK), `eventId` (indexed FK), `tickets`, `totalPrice` (`DECIMAL(12,2)`), `status`, `bookedAt`. Both foreign keys use `onDelete: Restrict`.

---

## Tech Stack

**Backend**
- Node.js, TypeScript, Express 5
- PostgreSQL, Prisma 7 (`@prisma/adapter-pg`, `pg`)
- JWT (`jsonwebtoken`), bcrypt, Zod

**Frontend**
- React, TypeScript
- Vite, Tailwind CSS, React Router

**Testing**
- Vitest, Supertest
- React Testing Library, jsdom

---

## Project Structure

```text
Event-Ticket-Booking-System/
├── backend/
├── frontend/
├── docs/
│   ├── adr/
│   ├── screenshots/
│   └── assumptions.md
├── prompts/
├── CLAUDE.md
├── primary_rules.md
├── PROMPTS.md
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js (with built-in `--env-file` support)
- npm
- PostgreSQL (separate development and test databases)

### Clone the Repository

```bash
git clone https://github.com/Deep-Kotak/Event-Ticket-Booking-System.git
cd Event-Ticket-Booking-System
```

`backend/` and `frontend/` are independent applications and must be installed and run from their own directories.

---

## Backend Setup

1. **Install dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your local values:
   ```bash
   cp .env.example .env
   ```
   - `DATABASE_URL` – Development PostgreSQL connection string
   - `JWT_SECRET`, `JWT_EXPIRES_IN` – JWT signing secret and expiry (default `8h`)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` – Seeded admin credentials
   - `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `DEMO_USER_NAME` – Seeded demo user credentials
   - `PORT` – HTTP server port (default `3000`)

3. **Generate Prisma client, migrate, and seed**:
   ```bash
   npm run prisma:generate
   npm run db:migrate
   npm run db:seed
   ```
   The seed script is idempotent and creates the admin user, demo user, and 6 sample events across all four categories (including one sold-out event).

4. **Configure the test database**:
   Copy `.env.test.example` to `.env.test` and set `DATABASE_URL`, `TEST_DATABASE_NAME` (must end with `_test`), `JWT_SECRET`, and `JWT_EXPIRES_IN`:
   ```bash
   cp .env.test.example .env.test
   npm run db:migrate:test
   ```

5. **Run and build**:
   - `npm run dev` – Compile TypeScript and start the server
   - `npm run build` – Compile TypeScript into `dist/`
   - `npm start` – Start the compiled server
   - `npm run typecheck` – Type-check without emitting files

---

## Frontend Setup

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **API configuration**:
   No `.env` file is required. [frontend/src/api/client.ts](frontend/src/api/client.ts) sends requests to relative `/api` paths, which [frontend/vite.config.ts](frontend/vite.config.ts) proxies to `http://localhost:3000` during local development.

3. **Run and build**:
   - `npm run dev` – Start the Vite development server
   - `npm run build` – Type-check and build for production
   - `npm run preview` – Preview the production build

---

## Testing

### Backend (`backend/`)

- `npm run test:unit` – Run unit tests (no database required)
- `npm run test:db` – Migrate the test database and run integration and API tests
- `npm test` – Run unit tests followed by database tests
- `npm run test:coverage` – Run all backend tests with coverage

### Frontend (`frontend/`)

- `npm test` – Run React Testing Library tests in `jsdom`
- `npm run test:coverage` – Run frontend tests with coverage

---

## Screenshots

### Login

![Login Page](docs/screenshots/login.png)

### Register

![Register Page](docs/screenshots/register.png)

### Events

![Events Page](docs/screenshots/events.png)

### My Bookings

![My Bookings Page](docs/screenshots/bookings.png)

### Admin Events

![Admin Events Page](docs/screenshots/admin-events.png)

---

## My AI Usage

AI tools were used under the working agreement in [primary_rules.md](primary_rules.md) and [ADR 005](docs/adr/005-testing-and-workflow.md):

- **Claude Chat** – Planning and requirement discussions.
- **Claude Code** – Backend implementation (Modules 0–9).
- **Google Antigravity** – Frontend implementation (Modules 10–11) and README documentation.

Decision and prompt logs are recorded in [PROMPTS.md](PROMPTS.md), and raw session exports belong in `prompts/`.

### Personal Reflection

<!-- TODO: Add your personal reflection on how AI tools affected your workflow. -->

---

## Key Design Decisions & Known Limitations

- **Layered backend architecture** – Domain, application, infrastructure, and HTTP layers with inward dependencies ([ADR 002](docs/adr/002-architecture.md)).
- **Atomic seat booking and cancellation** – Conditional updates inside `prisma.$transaction` backed by database constraints prevent overselling and double-cancellation ([ADR 002](docs/adr/002-architecture.md), [ADR 003](docs/adr/003-database-schema.md)).
- **Money and time handling** – `NUMERIC(12,2)` in PostgreSQL, integer paise in code/API, UTC timestamps in DB/API, and `Asia/Kolkata` formatting in the frontend ([ADR 003](docs/adr/003-database-schema.md)).
- **Known limitations** – Admin UI lists upcoming events only (`GET /api/events`), logged-out stateless JWTs remain valid until expiry, there is no per-user ticket cap across bookings, and Render's free tier may sleep after idle periods ([docs/assumptions.md](docs/assumptions.md), [ADR 001](docs/adr/001-technology-stack.md)).

---

## Deployment

- **Backend**: Render – Live.
- **Frontend**: Vercel – Pending.
- Production end-to-end workflow and database seeding are not yet verified.

---

## License

There is currently no root `LICENSE` file in this repository.
