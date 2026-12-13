# AI Usage Log

A running record of AI assistance on this project, written as the work happened
rather than reconstructed afterwards.

PROMPTS.md is a supplementary decision log. The complete, unedited AI chat
history required by the assignment lives in `prompts/` and is never edited.

**How to read this:** entries marked ⚠️ are places I rejected or corrected AI
output. Entries marked `(no prompt)` are work I did by hand. In this project
Claude Code writes the code from plans I approve, and I review every PR.

---

## Module 0: Project setup and test setup

### P1 — Module 0 brief
> You are the Developer for the Event Ticket Booking System, an Incubyte TDD kata. I am the reviewer. Work only on Module 0: Project Setup + Test Setup. Do not start any other module.

(The full brief — hard rules, documents and skills to commit, and the numbered
steps — is preserved unedited in `prompts/`.)

**Response:** Created `feature/project-setup` from `main` and committed, one
single-purpose commit each: the docs and ADRs, the three skills (adapting
prompt-log as instructed), the root `.gitignore` and folder placeholders, the
backend (ES-module `package.json`, strict NodeNext `tsconfig`, two-project
Vitest config, Prisma 7 config/schema/init migration with the hand-added
`seatsAvailable >= 0` CHECK, and the pg-adapter client factory) and the frontend
(Vite react-ts, linter + boilerplate removed, Tailwind v4, Vitest/jsdom/RTL,
`/api` dev proxy). Built the test-database reset helper test-first.
**My action:** Accepted. Every commit carries the AI co-author trailer and the
PR is left unmerged for my review.

### Q1 — database connection (asked before touching Postgres)
Before any database command I asked how to connect to the local database,
whether to create the dev/test databases, and whether to generate a `JWT_SECRET`.
**Answer:** Default `postgres` user at `localhost:5432` (password supplied
separately), both databases already exist, generate a random `JWT_SECRET`.

### P2 — continue
> continue

**Response:** The password was not yet available, so I completed all
database-independent work: scaffolded and configured the frontend end-to-end and
verified `npm run build` and `npm test`.
**My action:** Accepted. Flagged the deviation that the frontend commits now sit
ahead of the backend migration commit because the database was unavailable.

### P3 — continue
> continue

**Response:** Still no password, so I finished the remaining database-free
backend work: generated the Prisma client, added the client factory, and fixed
the Vitest config so `tsc` type-checks (`passWithNoTests` moved onto the
`test:unit` script, since Vitest treats it as a global option).
**My action:** Accepted. Flagged the deviation that the client factory (item
3.11) landed before the init migration (item 3.10).

### P4 — database password
> $env:PGPASSWORD = Read-Host "<database password redacted>"

(The password is redacted from this committed log; it lives only in the
never-committed `.env` / `.env.test`.)

**Response:** Verified the password connects to both existing databases, wrote
`.env` and `.env.test` with a generated `JWT_SECRET`, generated and applied the
init migration (confirmed the CHECK constraint in the dev database), then drove
the reset helper red → green. Final results: backend `typecheck` pass,
`test:unit` 0 tests (passWithNoTests), `test:db` 3/3 pass; frontend `build`
pass, `test` 0 tests.
**My action:** Accepted.

### (no prompt) — test-first reset helper
The reset-database test was committed red (missing helper confirmed by a run)
before the helper existed; the pure `assertIsConfiguredTestDatabase` guard and
`resetDatabase` were then written to pass. Red, green and the skipped refactor
were separate steps, each run before being reported.

---

## Module 1: Event entity

### P1 — Module 1 brief
> Module 1: Event Entity (Slice 1, domain only). Follow CLAUDE.md, primary_rules.md, both project skills and docs/adr/002, 003, 005. Work only on this module.

(The full brief — scope, the exact design for `errors.ts` and `event.ts`, the 15
numbered test behaviors and the TDD/commit rules — is preserved unedited in
`prompts/`.)

**Response:** Ran the pre-check (typecheck, test:unit, test:db all pass) on a
fresh `feature/event-entity` branch off the merged main, then drove all 15
behaviors test-first. Added `errors.ts` (DomainError plus InvalidEventDetails,
EventAlreadyStarted, InvalidSeatCount) and `event.ts` (an immutable Event with
create, fromPersistence, hasStarted, update and addSeats, sharing a private
`validate` helper) plus the test builders. Each behavior is a red commit (run,
confirmed failing for the expected reason) followed by a green commit (minimum
code, test:unit green).
**My action:** Accepted. 24 domain unit tests pass; `src/domain` is 100%
covered.

### (no prompt) — a test passed at red for the wrong reason, then strengthened
The "update rejects a started event" test (behavior 12) passed the moment it was
written — but not legitimately: EventAlreadyStarted was not yet exported, so
`toThrow(undefined)` only checked that *something* threw, and the default update
details were in the past relative to the post-start `now`, so `validate` threw
InvalidEventDetails. Rather than record a false early pass, I rewrote the test to
pass otherwise-valid future details so the started-guard is the only possible
cause of a throw, re-ran to confirm a real red, then implemented the guard. No
behavior passed legitimately at red.

### (no prompt) — refactor: shared validation extracted
Once update needed create's checks, a separate behavior-preserving refactor
commit moved the normalization and validation into a private static `validate`
used by both create and update (all tests still green).

---

## Module 2: Booking creation rules

### P1 — Pre-Module 2 working agreement
> Before starting Module 2:
>
> 1. Read and understand CLAUDE.md, primary_rules.md, both project skills, docs/adr/002 and docs/adr/005.
> 2. Treat these files as the project's authoritative working agreement, even if they are Claude Code-specific files.
> 3. Do not assume that Claude Code skills are automatically active in Antigravity.
> 4. Follow all applicable project rules manually.
> 5. Do not modify any file outside Module 2 scope.
> 6. Do not merge the PR. Stop after opening it and reporting the results.
> 7. Work one behavior at a time and show the RED test result before making the GREEN implementation.

**Response:** Read and acknowledged the authoritative working agreement, ADRs, and skills before starting Module 2.
**My action:** Accepted.

### P2 — Module 2 brief
> Module 2: Booking Creation Rules (Slice 2, domain only). Follow CLAUDE.md, primary_rules.md, both project skills and docs/adr/002, 005. Work only on this module.

(The full brief — pre-checks, domain-only scope, exact design for `errors.ts`, `booking.ts`, `event.ts`, `builders.ts`, the 9 behaviors, and TDD/PR rules — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #2 merged, created `feature/booking-creation-rules`, confirmed `typecheck` and `test:unit` (24/24) pass, and drove all 9 behaviors test-first. Added `InvalidTicketCount` and `InsufficientSeats` to `errors.ts`, `Booking` (`BookingStatus`, `Booking.create`) in `booking.ts`, `Event.createBooking` in `event.ts`, and `buildSavedEvent` in `builders.ts`, plus a `refactor:` commit extracting `assertCanBook` to keep `createBooking` concise. Four tests (price snapshot, exact seats boundary, sold-out event, and in-memory immutability) passed immediately at RED as expected and were committed as `test:` without faking failures. Final checks: `typecheck` pass, `test:unit` 36/36 pass, `test:coverage` 39/39 pass with 100% coverage in `src/domain`.
**My action:** Pending PR review.

---

## Module 3: Booking cancellation rules

### P1 — Module 3 brief
> # Module 3: Booking Cancellation Rules (Slice 3, Domain Only)
> Follow `CLAUDE.md`, `primary_rules.md`, both project skills, and `docs/adr/002`, `docs/adr/005`.
> Work only on Module 3. Do not expand the scope.

(The full brief — pre-checks, domain-only scope, exact design for `errors.ts`, `booking.ts`, `builders.ts`, the 5 behaviors in `booking.test.ts`, TDD/refactor/attribution rules, and PR requirements — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #3 and PR #4 merged, created `feature/booking-cancellation-rules`, confirmed `typecheck` and `test:unit` (36/36) pass, and drove all 5 behaviors test-first with genuine RED failures for every behavior. Added `NotBookingOwner` and `BookingAlreadyCancelled` to `errors.ts`, `Booking.fromPersistence` and `Booking.cancel` in `booking.ts`, `buildSavedBooking` in `builders.ts`, and `booking.test.ts` (6 tests), plus one `refactor:` commit extracting `assertCanCancel`. Final checks: `typecheck` pass, `test:unit` 42/42 pass (2 files), `test:coverage` 45/45 pass (3 files) with 100% coverage in `src/domain`.
**My action:** Pending PR review.

---

## Module 4: Auth

### P1 — Module 4 brief
> Module 4: Auth (Slice 4: service, repository, infrastructure, API). Follow CLAUDE.md, primary_rules.md, both project skills and docs/adr/002, 003, 004, 005. Work only on this module. Windows: all npm scripts must work on Windows.

(The full brief — pre-checks, single-dependency commits, build config, application/infrastructure/HTTP design, all 18 behaviors, and verification steps — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #5 merged and `.env`/`.env.test` have 64-char `JWT_SECRET`s, installed each dependency in its own commit, added `tsconfig.build.json` and `build`/`start`/`dev` scripts, and built `AuthService`, `UserRepository` contract + `InMemoryUserRepository` + `PrismaUserRepository` (matching Prisma 7 `@prisma/adapter-pg` P2002 `constraint.index`), `BcryptPasswordHasher`, `JwtTokenService`, `config.ts`, `container.ts`, `app.ts`, `server.ts`, auth routes/controller/schemas, and `errorHandler` test-first. Updated `CLAUDE.md` with the new run commands and verified `POST /api/auth/register` and `/login` against a live server. Final checks: `typecheck` pass, `build` pass, `test:unit` 53/53 pass (4 files), `test:db` 18/18 pass (5 files), `test:coverage` 71/71 pass (94.59% lines, 85.86% branches).
**My action:** Pending PR review.

---

## Module 5: Event management

### P1 — Pre-Module 5 decisions and pre-check
> Before starting Module 5 implementation, confirm these approved design decisions:
> 1. AUTHENTICATION_REQUIRED (401) and ADMIN_REQUIRED (403).
> 2. BookingRepository initially contains only existsForEvent(eventId).
> 3. The foreign-key deletion case is tested only against Prisma.

**Response:** Confirmed all three design decisions, updated `main` (PR #6 merged), created `feature/event-management`, and verified `typecheck`, `test:unit` (53/53), and `test:db` (18/18) passed before writing any code.
**My action:** Accepted.

### P2 — Module 5 brief
> Module 5: Event Management (Slice 5) plus requireAuth and requireAdmin. Follow CLAUDE.md, primary_rules.md, both project skills and docs/adr/002, 003, 005. Work only on this module. Windows-compatible scripts only.

(The full brief — `Clock`, `EventRepository`, `BookingRepository`, `EventService`, `DuplicateEventCode`, `EventNotFound`, `EventHasBookings`, `AuthenticationRequired`, `AdminRequired`, `SystemClock`, Prisma mappers/repositories, `requireAuth`, `requireAdmin`, event routes/controller/schemas, and all 29 behaviors — is preserved unedited in `prompts/`.)

**Response:** Implemented `EventService` (9 unit tests), `EventRepository` contract against `InMemoryEventRepository` and `PrismaEventRepository` (with exact Decimal/paise mappers, UTC `startsAt` round-trip, and P2003 FK translation), `PrismaBookingRepository.existsForEvent`, `SystemClock`, `requireAuth`/`requireAdmin`, event HTTP schemas/controller/routes, and `container.ts`/`app.ts` wiring. Final checks: `typecheck` pass, `build` pass, `test:unit` 65/65 pass (5 files), `test:db` 40/40 pass (8 files), `test:coverage` 105/105 pass (13 files, 94.7% lines, 86.56% branches).
**My action:** Pending PR review.

---

## Module 6: Event browsing

### P1 — Module 6 brief
> Module 6: Event Browsing (Slice 6). Follow CLAUDE.md, primary_rules.md, both project skills and docs/adr/002, 003, 005. Work only on this module. Windows-compatible scripts only. No new dependencies.

(The full brief — `EventSearchCriteria`, `EventRepository.search`, `EventService.listUpcoming` / `searchEvents`, `PrismaEventRepository.search`, `searchQuerySchema`, `GET /api/events` & `GET /api/events/search`, and all 13 behaviors — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #7 merged, created `feature/event-browsing`, and implemented `EventService.listUpcoming`/`searchEvents`, `EventRepository.search` in both `InMemoryEventRepository` and `PrismaEventRepository` (using `paiseToDecimal` and case-insensitive `contains`), `searchQuerySchema` (handling empty strings and range refinements), and authenticated `GET /api/events` and `GET /api/events/search` routes. Final checks: `typecheck` pass, `build` pass, `test:unit` 74/74 pass (5 files), `test:db` 55/55 pass (9 files), `test:coverage` 129/129 pass (14 files, 95.3% lines, 88.88% branches).
**My action:** Pending PR review.

---

## Module 7: Booking tickets

### P1 — Module 7 decisions and brief
> I approve both Module 7 design decisions:
> 1. InMemoryBookingRepository will share the InMemoryEventRepository's event data and handle seat reservation consistently.
> 2. The successful booking API response will be 201:
>    { booking: { id, userId, eventId, tickets, totalPricePaise, status, bookedAt } }

(The full Module 7 brief — `BookingRepository.createWithSeatReservation`, `BookingService.bookTickets`, `toBooking`/`toBookingData`, transactional conditional seat decrement in `PrismaBookingRepository`, `bookBodySchema`, `BookingController`, `POST /api/events/:id/book`, concurrent reservation test, and API tests — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #8 merged, created `feature/ticket-booking`, and implemented `BookingService.bookTickets` (2 unit tests), `BookingRepository` contract against `InMemoryBookingRepository` (sharing `InMemoryEventRepository`) and `PrismaBookingRepository` (atomic conditional `updateMany` + `booking.create` inside `prisma.$transaction`), `toBooking`/`toBookingData` mappers, concurrent reservation race test (`Promise.allSettled`, 1 fulfilled / 1 `InsufficientSeats` / 0 seats left), and `POST /api/events/:id/book` (7 API tests). Final checks: `typecheck` pass, `build` pass, `test:unit` 78/78 pass (6 files), `test:db` 66/66 pass (10 files), `test:coverage` 144/144 pass (16 files, 95.72% lines, 89.41% branches).
**My action:** Pending PR review.

---

## Module 8: My bookings and cancellation

### P1 — Module 8 decisions and brief
> Now start Module 8: My Bookings and Cancellation (Slice 8).
> Approved decisions:
> 1. Bookings must be ordered newest first by bookedAt descending, then id descending.
> 2. List response: { bookings: [...] }.
> 3. Cancellation response: { booking: {...} }, using the existing Module 7 booking response shape.

(The full Module 8 brief — `BookingWithEvent`, `BookingNotFound`, `BookingService.listMyBookings`/`cancelBooking`, `PrismaBookingRepository.findById`/`findForUser`/`cancelAndReleaseSeats`, double-cancel race test, `GET /api/bookings/me`, and `POST /api/bookings/:id/cancel` — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #9 merged, created `feature/my-bookings-cancellation`, and implemented `BookingService.listMyBookings`/`cancelBooking` (3 new unit tests), `BookingRepository` contract (`findById`, `findForUser` ordered newest first, `cancelAndReleaseSeats`) against `InMemoryBookingRepository` and `PrismaBookingRepository` (transactional conditional `CONFIRMED` -> `CANCELLED` update + seat restoration), double-cancel concurrency race test (`Promise.allSettled`, 1 fulfilled / 1 `BookingAlreadyCancelled` / seats restored once), and `GET /api/bookings/me` + `POST /api/bookings/:id/cancel` (8 API tests). Final checks: `typecheck` pass, `build` pass, `test:unit` 85/85 pass (6 files), `test:db` 79/79 pass (11 files), `test:coverage` 164/164 pass (17 files, 95.82% lines, 89.32% branches).
**My action:** Pending PR review.

---

## Module 9: Seed data

### P1 — Module 9 decisions and brief
> I approve both Module 9 design decisions:
> 1. Demo user credentials must come from DEMO_USER_EMAIL, DEMO_USER_PASSWORD and DEMO_USER_NAME environment variables.
> 2. Create exactly one sold-out sample event with seatsAvailable = 0.

(The full Module 9 brief — `src/infrastructure/prisma/seed.ts` (`runSeed`), 6 fictional sample events across all four categories at 19:00 IST / 13:30 UTC, `prisma/seed.ts` Zod-validated entry, `tsconfig`/`package.json`/`.env.example` config, and `seed.test.ts` — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #10 merged, created `feature/seed-data`, committed TypeScript build config, `db:migrate`/`db:seed` scripts, and `.env.example` updates, and implemented `runSeed` (`src/infrastructure/prisma/seed.ts`) + thin entry (`prisma/seed.ts`) test-first (`seed.test.ts`, 4 tests). Ran `npm run db:seed` twice against the dev database: Run 1 `{ usersCreated: 2, eventsCreated: 6 }`, Run 2 `{ usersCreated: 0, eventsCreated: 0 }`. Updated `CLAUDE.md`. Final checks: `typecheck` pass, `build` pass, `test:unit` 85/85 pass (6 files), `test:db` 83/83 pass (12 files), `test:coverage` 168/168 pass (18 files, 96.09% lines, 89.56% branches, `seed.ts` 100%).
**My action:** Pending PR review.

---

## Module 10: Frontend foundation

### P1 — Module 10 brief (Google Antigravity)
> You are the developer for the Event Ticket Booking System, an Incubyte TDD kata. I am the reviewer. Work only on Module 10: Frontend Foundation. Do not start any other module.

(Implemented using Google Antigravity. The full brief — pre-checks, multi-tool AI trailer doc updates, `react-router` & `test-setup.ts`, `types/api.ts`, `lib/date-time.ts`, `lib/money.ts`, `api/client.ts`, `api/auth-api.ts`, `auth/AuthContext.tsx`, `auth/RequireAuth.tsx`, `ui/` components, `Header`/`Layout`, `LoginPage`, `RegisterPage`, `NotFoundPage`, placeholder pages, `App`/`main` routing, all 7 test suites, and manual smoke check — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #11 merged, created `feature/frontend-foundation`, updated AI attribution trailers in `primary_rules.md`, Clean Code `SKILL.md`, and `docs/adr/005-testing-and-workflow.md`, installed `react-router`, configured `src/test-setup.ts`, and implemented all Module 10 utilities, API client, auth context/guard, UI components, pages, and routes test-first (separate RED and GREEN commits). Final checks: frontend `build` pass, `test` 22/22 pass (7 files), `test:coverage` 83.23% lines / 81.57% branches; backend `test:unit` 85/85 pass (6 files); manual browser smoke check 6/6 passed.
**My action:** Pending PR review.

---

## Module 11: Frontend features

### P1 — Module 11 brief (Google Antigravity)
> You are the developer for the Event Ticket Booking System, an Incubyte TDD kata. I am the reviewer. Work only on Module 11: Frontend Features. Do not start any other module.

(Implemented using Google Antigravity. The full brief — pre-checks, `utcIsoToIstInput`, `types/api.ts`, `events-api.ts`, `bookings-api.ts`, `EventCard`, `BookTicketsForm`, `EventFilters`, `EventsPage`, `BookingCard`, `MyBookingsPage`, `EventForm`, `AddSeatsForm`, `AdminEventsPage`, all 7 TDD behaviors, manual end-to-end check on desktop & mobile, and PR requirements — is preserved unedited in `prompts/`.)

**Response:** Verified `main` has PR #12 merged, created `feature/frontend-features`, and implemented `utcIsoToIstInput`, event & booking API types/clients, `EventCard`, `BookTicketsForm`, `EventFilters`, `EventsPage`, `BookingCard`, `MyBookingsPage`, `EventForm`, `AddSeatsForm`, and `AdminEventsPage` test-first with separate RED and GREEN commits. Final checks: frontend `build` pass, `test` 38/38 pass (13 files), `test:coverage` 78.21% lines / 73.07% branches; backend `test:unit` 85/85 pass (6 files); manual browser verification 15/15 steps passed (including 375px mobile width).
**My action:** Pending PR review.








