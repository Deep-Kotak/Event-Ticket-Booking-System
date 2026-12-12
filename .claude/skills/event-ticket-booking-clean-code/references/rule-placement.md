# Business rule placement (Phase 3, finalized)

Read this before writing or reviewing booking, cancellation, seat or event logic.

## Principle: one home per kind of check

| Kind of check | Home |
|---|---|
| Shape: is the input well formed (present, right type) | HTTP layer, Zod |
| Identity and role: valid JWT, admin | HTTP layer, auth middleware |
| Meaning: is it allowed by the business | Domain (`Event`, `Booking`) |
| Coordination: load, decide, save | Application services |
| Integrity: last line of defence | Database constraints and atomic updates, via infrastructure |

## Rule map

| # | Rule | Home |
|---|---|---|
| 1 | Ticket count is a whole number, at least 1 | Domain. Zod only checks it is a number |
| 2 | Tickets do not exceed seats available | Domain check for the clear error, plus atomic conditional update in the Prisma repository |
| 3 | Seats unchanged when a booking request is invalid | Domain rejects before saving; booking and seat update run in one transaction |
| 4 | Booking is allowed only before the event starts; rejected if the event has already started | Domain, using `now` from the injected `Clock` |
| 5 | Total price = ticket price at booking time × tickets | Domain, copied when the booking is created |
| 6 | Booking stores user, event, tickets, total price, booked at, status `CONFIRMED` | Domain |
| 7 | The booking owner may cancel; anyone else is rejected | Domain, using the authenticated user ID |
| 8 | Cancellation is allowed only before the event starts; rejected if the event has already started | Domain, using the `Clock` |
| 9 | A booking cannot be cancelled twice | Domain check, plus conditional status update in the repository |
| 10 | Cancelling returns the tickets to seats available | Service coordinates; repository commits status change and seat restore in one transaction |
| 11 | Event codes are unique on create and update | Service checks through the repository for the clear error; database unique constraint catches races; repository translates the constraint error into `DuplicateEventCode` |
| 12 | Admin-only actions | HTTP middleware `requireAdmin` |
| 13 | Added seats are a positive whole number | Domain |
| 14 | Event fields valid (price ≥ 0, seats ≥ 0, known category) | Zod for types and required fields; domain for business limits |
| 15 | Upcoming events list and search filters | Repository query, with `now` passed in by the service |
| 16 | An event with any bookings (confirmed or cancelled) cannot be deleted | Service checks through the booking repository for the clear error; foreign key set to restrict on delete catches races; repository translates the foreign key error into `EventHasBookings` |
| 17 | Emails are trimmed and lowercased; event codes are trimmed and uppercased | Emails: auth service, before saving and before login lookup. Event codes: `Event` entity on creation and update |

## Required atomic patterns

### Booking (rules 2, 3)
1. Service loads the event and calls `event.createBooking(userId, tickets, now)`. The entity validates and builds the booking. It does not change seats in memory.
2. Repository, in one transaction:
   - Decrease seats only if enough remain: update where `id = eventId AND seatsAvailable >= tickets`.
   - If no row was updated, throw `InsufficientSeats` and save nothing.
   - Create the booking row.

### Cancellation (rules 7 to 10)
1. Service loads the booking and its event and calls `booking.cancel(requestingUserId, eventStartsAt, now)`. The entity rejects the request if the requester is not the owner (`NotBookingOwner`), if the booking is already cancelled (`BookingAlreadyCancelled`), or if the event has already started (`EventAlreadyStarted`). Otherwise it sets the status to `CANCELLED`.
2. Repository, in one transaction:
   - Mark cancelled only if still confirmed: update where `id = bookingId AND status = CONFIRMED`.
   - If no row was updated, throw `BookingAlreadyCancelled` and restore no seats.
   - Increase the event's seats by the booking's tickets.

Two simultaneous requests can never both pass these conditions, so seats are never oversold and never restored twice. Integration tests against the test database must cover both races.

### Event deletion (rule 16)
1. Service checks whether any bookings exist for the event. If any do, throw `EventHasBookings`.
2. Repository deletes the event. If the database refuses because of the foreign key (a booking was created in between), translate that error into `EventHasBookings`.

## Data representation

| Concern | Rule |
|---|---|
| IDs | Auto-increment integers for User, Event, Booking. Route `:id` values are validated by Zod as positive integers (400 if not); a valid ID with no row is 404 |
| Money in the database | `NUMERIC(12,2)` for `ticketPrice` and `totalPrice` |
| Money in domain and API | Integer paise (`ticketPricePaise`, `totalPricePaise`). Never floats |
| Money conversion | Only in Prisma repository mappers, using Prisma's own `Decimal` |
| Time in the database | `timestamptz` for every date column, handled in UTC |
| Time in API | ISO 8601 UTC strings, validated by Zod |
| Time in domain | Compare exact moments against `clock.now()`. No time zone logic |
| Time in frontend | Fixed application time zone Asia/Kolkata for display and input. All conversion in one frontend date module. IST is always UTC+05:30 |
| Database integrity | Primary keys, foreign keys (Booking → Event restricts delete), unique `User.email` and `Event.code`, NOT NULL columns, enums for role, category and status, CHECK `seatsAvailable >= 0` |
| Indexes | Automatic unique indexes, plus `Event.startsAt`, `Booking.userId`, `Booking.eventId`. No others without a matching query |

## Errors and status codes

Domain errors live in `domain/errors.ts`, use case errors in `application/errors.ts`, all extending one `DomainError` base with a stable `code`. Status mapping lives only in the HTTP error middleware.

| Status | Errors |
|---|---|
| 400 | Zod validation (with `details`), `InvalidTicketCount`, `InvalidSeatCount`, `InvalidEventDetails` |
| 401 | Missing or invalid JWT, `InvalidCredentials` (same message for unknown email and wrong password) |
| 403 | Not admin, `NotBookingOwner` |
| 404 | `EventNotFound`, `BookingNotFound` |
| 409 | `DuplicateEventCode`, `EmailAlreadyRegistered`, `InsufficientSeats`, `EventAlreadyStarted`, `BookingAlreadyCancelled`, `EventHasBookings` |
| 500 | Anything unexpected: generic message to the client, full error logged with `console.error` |

Response shapes:
- Every error uses the common structure: `{ "error": { "code": "...", "message": "..." } }`.
- Validation errors (400 from Zod) also include a `details` list identifying each invalid field: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "tickets", "message": "..." }] } }`.
- No other error includes `details`.

## Testing by rule

- Rules 1, 4 to 9, 13, 14, 17 (event codes): domain unit tests, no database. Test both the allowed and the rejected case.
- Rules 10, 11, 16, 17 (emails) (service side): service tests with in-memory fake repositories that honor the same conditions as the Prisma ones.
- Rules 2, 9, 10, 11, 16 (database side): repository integration tests against the test database, including paise ↔ decimal conversion.
- Rule 12 and the status code table: Supertest API tests.
