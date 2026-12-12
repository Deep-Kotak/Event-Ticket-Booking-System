# ADR 002: Architecture, Business Rules and Error Design

Status: Accepted
Date: 2026-12-12

## Context

The kata is mostly about business rules: ticket counts, booking and cancelling before the event starts, price snapshots, ownership and unique event codes. Reviewers look for those rules to be isolated, unit tested and independent of Express and Prisma. The design must stay simple enough to explain and extend in a live interview.

## Decision 1: Layered architecture with repository interfaces

| Layer | Folder | Owns | Must not |
|---|---|---|---|
| HTTP | `http/` | Routes, thin controllers, auth middleware, Zod schemas, error middleware | Contain business rules or Prisma calls |
| Application | `application/` | Services (use cases), repository interfaces, `Clock`, `PasswordHasher`, `TokenService` interfaces, application errors | Import Express or Prisma |
| Domain | `domain/` | `Event` and `Booking` entity classes, domain errors | Import Express, Prisma, Zod or anything HTTP |
| Infrastructure | `infrastructure/` | Prisma repositories, row and entity mappers, transactions, database error translation, bcrypt and JWT implementations, system clock | Contain business decisions |

- Dependencies point inward. Infrastructure implements interfaces owned by the application layer (dependency inversion).
- All wiring uses plain constructor arguments in one composition file (`container.ts`). No dependency injection framework.
- The current time always comes from an injected `Clock`, so time-based rules are testable with a fixed clock.

## Decision 2: Where business rules live

| Kind of check | Home |
|---|---|
| Shape: is the input well formed | HTTP layer, Zod |
| Identity and role | HTTP layer, `requireAuth` and `requireAdmin` |
| Meaning: is it allowed by the business | Domain entities |
| Coordination: load, decide, save | Application services |
| Integrity: last line of defence | Database constraints and atomic updates, via infrastructure |

The full rule map (17 rules) and the required atomic patterns are in `.claude/skills/event-ticket-booking-clean-code/references/rule-placement.md`. Key points:

- Booking: the entity validates and builds the booking. The repository decreases seats with a conditional update (`WHERE seatsAvailable >= tickets`) and inserts the booking in one transaction. If no row is updated, `InsufficientSeats` is thrown and nothing is saved.
- Cancellation: the entity checks owner, status and start time. The repository updates the status only if still `CONFIRMED` and restores seats in the same transaction. If no row is updated, `BookingAlreadyCancelled` is thrown and no seats are restored.
- Unique event code and event deletion: the service checks first for a clear error. The database unique constraint and restrictive foreign key catch races, and the repository translates those database errors into the same domain errors.
- The authenticated user ID always comes from the JWT, passed controller to service to domain, never from the request body.

## Decision 3: Domain objects

- Two small entity classes only: `Event` and `Booking`. No inheritance, no base entity, no separate value object classes.
- Category and booking status are TypeScript union types.
- Entities validate when created, so invalid entities cannot exist.
- `Event.create(details, now)` creates new events and checks the start time is in the future. `Event.fromPersistence(record)` loads existing events without that check.
- `event.createBooking(userId, tickets, now)` validates and builds a booking with the price snapshot. It does not change seats in memory; the repository does the atomic seat update.
- `booking.cancel(requestingUserId, eventStartsAt, now)` validates and sets the status to `CANCELLED`.
- Methods stay small (ideally under 20 lines) with three parameters or fewer.
- User is a database table but not a domain entity. Auth uses a `UserRepository` interface and plain user records.

## Decision 4: Error design

- One `DomainError` base class (extends `Error`, adds a stable `code`). This is the only inheritance in the backend.
- Business rule errors in `domain/errors.ts`: `InvalidTicketCount`, `InvalidSeatCount`, `InvalidEventDetails`, `InsufficientSeats`, `EventAlreadyStarted`, `NotBookingOwner`, `BookingAlreadyCancelled`, `DuplicateEventCode`.
- Use case errors in `application/errors.ts`: `EventNotFound`, `BookingNotFound`, `EmailAlreadyRegistered`, `InvalidCredentials`, `EventHasBookings`.
- Status codes are mapped in one HTTP error middleware. Express 5 forwards async errors, so controllers have no try/catch.

| Status | Errors |
|---|---|
| 400 | Zod validation, `InvalidTicketCount`, `InvalidSeatCount`, `InvalidEventDetails` |
| 401 | Missing, invalid or expired JWT, `InvalidCredentials` |
| 403 | Not admin, `NotBookingOwner` |
| 404 | `EventNotFound`, `BookingNotFound` |
| 409 | `DuplicateEventCode`, `EmailAlreadyRegistered`, `InsufficientSeats`, `EventAlreadyStarted`, `BookingAlreadyCancelled`, `EventHasBookings` |
| 500 | Anything unexpected: generic message to the client, full error logged with `console.error` |

Response shapes:
- Every error: `{ "error": { "code": "...", "message": "..." } }`
- Validation errors also include `details`: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "tickets", "message": "..." }] } }`
- No other error includes `details`. Messages never leak stack traces or SQL. Login uses one message for unknown email and wrong password.

## Booking flow: `POST /api/events/:id/book`

Allowed when the user is logged in, the event exists, the ticket count is a whole number from 1 to seats available, and the event has not started yet.

1. `requireAuth` attaches the user ID. Missing or invalid JWT: 401. Zod: invalid `:id` or non-number tickets: 400.
2. Service loads the event. Not found: 404 `EventNotFound`.
3. `event.createBooking(userId, tickets, now)`: tickets not a whole number or less than 1: 400 `InvalidTicketCount`. More than seats available: 409 `InsufficientSeats`. Event has already started: 409 `EventAlreadyStarted`. Otherwise builds the booking with the price snapshot, status `CONFIRMED`, booked at now.
4. Repository transaction: conditional seat decrease. No row updated: 409 `InsufficientSeats`. Then insert the booking.
5. 201 Created with the booking.

## Cancellation flow: `POST /api/bookings/:id/cancel`

Allowed when the requester is the booking owner, the booking is still `CONFIRMED`, and the event has not started yet.

1. `requireAuth` attaches the user ID. Missing or invalid JWT: 401. Zod: invalid `:id`: 400.
2. Service loads the booking (not found: 404 `BookingNotFound`) and its event.
3. `booking.cancel(userId, event.startsAt, now)`: requester is not the owner: 403 `NotBookingOwner`. Already cancelled: 409 `BookingAlreadyCancelled`. Event has already started: 409 `EventAlreadyStarted`. Otherwise status becomes `CANCELLED`.
4. Repository transaction: conditional status update. No row updated: 409 `BookingAlreadyCancelled`. Then restore seats.
5. 200 OK with the cancelled booking.

## Consequences

- Business rules are unit tested in milliseconds with in-memory fakes and a fixed clock.
- Concurrency is handled by the database, not by in-memory state.
- Slightly more structure than a simple MVC app, which is justified by testability and clarity.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Simple MVC with Prisma in route handlers | Rules mixed with HTTP and database code; every test needs a database |
| Services calling Prisma directly | Unit tests must mock Prisma, which is brittle |
| Full hexagonal or DDD with a DI container | Overkill for this size |
| Plain types with rule functions | Rules separated from the data they protect; less natural for OO and SOLID discussion |
| Errors carrying HTTP status codes | Domain would know about HTTP |
| Result objects instead of exceptions | Verbose and unusual in Express |
