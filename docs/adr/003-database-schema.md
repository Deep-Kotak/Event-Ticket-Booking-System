# ADR 003: Database Schema

Status: Accepted
Date: 2026-12-12

## Context

The schema must store users, events and bookings exactly as the PDF requires, keep money exact, handle time zones safely, protect integrity under concurrent requests, and stay simple.

## Decision 5.1: Tables, columns, relationships and IDs

| Table | Columns |
|---|---|
| User | id, name, email, passwordHash, role (`USER` / `ADMIN`), createdAt, updatedAt |
| Event | id, code, name, venue, category (`CONCERT` / `CONFERENCE` / `SPORTS` / `THEATRE`), startsAt, ticketPrice, seatsAvailable, createdAt, updatedAt |
| Booking | id, userId, eventId, tickets, totalPrice, status (`CONFIRMED` / `CANCELLED`), bookedAt |

- One user has many bookings. One event has many bookings.
- IDs are auto-increment integers. Route `:id` values are validated by Zod as positive integers (400 if not). A valid ID with no row returns 404.
- Security comes from authentication, authorization and ownership checks, not from hiding IDs.
- Prisma defaults for naming: singular PascalCase models, camelCase fields, no extra mapping.
- Left out on purpose: total capacity, `cancelledAt`, event description or image, a roles table.

## Decision 5.2: Money and time

| Concern | Decision |
|---|---|
| Money in the database | `NUMERIC(12,2)` for `ticketPrice` and `totalPrice` (Prisma `Decimal`) |
| Money in domain and API | Integer paise (`ticketPricePaise`, `totalPricePaise`). Never floats |
| Money conversion | Only in the Prisma repository mappers, using Prisma's own `Decimal` |
| Money display | Frontend formats paise as rupees with the browser's built-in `Intl.NumberFormat` |
| Currency | INR only |
| Time in the database | `timestamptz` for every date column, handled in UTC |
| Time in the API | ISO 8601 UTC strings, validated by Zod |
| Time in the domain | Exact moments compared with `clock.now()`. No time zone logic |
| Time in the frontend | Fixed application time zone Asia/Kolkata for display and input, in one date module. IST is always UTC+05:30. Date range search sends 00:00 IST on the from-day and 23:59:59.999 IST on the to-day, converted to UTC |

## Decision 5.3: Constraints and indexes

| Constraint | Table |
|---|---|
| Primary key on `id` | All |
| Foreign key `userId` to User | Booking |
| Foreign key `eventId` to Event, restrict on delete | Booking |
| Unique `email` | User |
| Unique `code` | Event |
| NOT NULL on every column | All |
| Enums for role, category, status | All |
| CHECK `seatsAvailable >= 0`, added by hand to the generated migration | Event |

Normalization before uniqueness:
- Emails are trimmed and lowercased in the auth service before saving and before login lookup.
- Event codes are trimmed and uppercased in the `Event` entity.

Indexes:
- Automatic unique indexes on `User.email` and `Event.code`.
- `Event.startsAt` for the upcoming list and date range search.
- `Booking.userId` for My Bookings.
- `Booking.eventId` for the event bookings check.
- No other indexes. Name and venue use case-insensitive contains matching without an index, which is fine at this scale.

## Decision 5.4: Deleting events with bookings

- An event with any bookings, confirmed or cancelled, cannot be deleted. The API returns 409 `EventHasBookings`.
- The service checks for bookings first and gives the clear error. The foreign key set to restrict on delete stops a race, and the repository translates that database error into the same error.
- Admins can still edit upcoming events that have bookings (see P3 in `docs/assumptions.md`).

## Consequences

- Money and time are always exact and unambiguous.
- The database refuses duplicate codes and emails, orphan bookings, negative seats and deletion of booked events, even if application code has a bug.
- Two small conversion points exist: paise and decimal in the repository mappers, UTC and IST in the frontend date module.

## Alternatives considered

| Alternative | Why not |
|---|---|
| UUID IDs | Not needed; access is protected by authorization. Integer IDs are simpler and readable |
| Floats for money | Rounding errors |
| Integer paise in the database | Normal integer columns can overflow on large booking totals |
| Timestamps without time zone | Ambiguous moments |
| CHECK constraints on every numeric field | Repeats rules already enforced and tested in the domain |
| Cascade delete of bookings | Silently destroys users' booking history |
| Soft delete or "cancel event" | Beyond the PDF; a natural live extension instead |
