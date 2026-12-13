# Event Ticket Booking System

Incubyte TDD kata: a full stack event ticket booking app.
Backend: Node.js, TypeScript, Express 5, PostgreSQL, Prisma 7 (backend/).
Frontend: React, TypeScript, Vite, Tailwind CSS (frontend/).

Always follow the working agreement in @primary_rules.md.

## Sources of truth (read before any task)
- docs/assumptions.md: requirements, business rules, resolved gaps
- docs/adr/: approved stack, architecture, database schema, project structure
- .claude/skills/event-ticket-booking-clean-code/: Clean Code, SOLID, TDD rules and the business rule placement map

If a request conflicts with these documents, stop and ask. Never change an approved decision on your own.

## Commands

Each app is independent; run its commands from inside `backend/` or `frontend/`
after `npm install`. The backend needs `.env` (dev) and `.env.test` (test),
copied from the committed `*.example` files. Prisma 7 does not load `.env`
automatically.

### Backend (`backend/`)
- `npm run build` — compile TypeScript into `dist/` using `tsconfig.build.json`
- `npm run start` — start the compiled server (`node --env-file-if-exists=.env dist/src/server.js`)
- `npm run dev` — build and start the backend server
- `npm run typecheck` — type-check with `tsc`, no emit
- `npm run prisma:generate` — generate the Prisma client into `generated/`
- `npm run db:migrate` — apply migrations to the configured database (`prisma migrate deploy`)
- `npm run db:migrate:test` — apply migrations to the test database (loads `.env.test`)
- `npm run db:seed` — build and seed the admin, demo user, and sample events (loads `.env`)
- `npm run test:unit` — fast unit tests, no database
- `npm run test:db` — migrate the test database, then run integration and API tests
- `npm test` — unit tests, then database tests
- `npm run test:coverage` — all tests with v8 coverage

### Frontend (`frontend/`)
- `npm run dev` — start the Vite dev server (proxies `/api` to the backend on port 3000)
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build
- `npm test` — run tests once in the jsdom environment
- `npm run test:coverage` — tests with v8 coverage
