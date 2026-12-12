# Requirements, Assumptions and Workflow

Phase 1 of the planning. This file turns the assignment PDF into a complete set of requirements, records how gaps in the PDF were resolved, and lists known limitations.

Status: Accepted
Date: 2026-12-12

## 1. Roles

| Role | Can do |
|---|---|
| Guest | Register, log in |
| User | Everything a guest can, plus view and search upcoming events, book tickets, view own bookings, cancel own bookings |
| Admin | Everything a user can, plus create, update and delete events, and add seats |

## 2. User workflows

| Workflow | Steps |
|---|---|
| Register | Fill in name, email, password. Account is created with role `USER` |
| Log in | Enter email and password. Receive a JWT and basic user info |
| Browse | See upcoming events on the events page |
| Search and filter | Filter by name, venue, category, date range and price range |
| Book | Choose a ticket count on an event and confirm. Seats available decrease by that count |
| View bookings | See own bookings on the My Bookings page |
| Cancel | Cancel an own confirmed booking before the event starts. Tickets return to seats available |
| Admin: manage events | Create, update and delete events, and add seats, on the admin events page |
| Log out | Session is cleared and the user returns to the login page |

## 3. API endpoints (from the PDF)

| Method and path | Access |
|---|---|
| `POST /api/auth/register` | Public |
| `POST /api/auth/login` | Public |
| `GET /api/events` | Logged in |
| `GET /api/events/search` | Logged in |
| `POST /api/events` | Admin |
| `PUT /api/events/:id` | Admin |
| `DELETE /api/events/:id` | Admin |
| `POST /api/events/:id/book` | Logged in |
| `POST /api/events/:id/add-seats` | Admin |
| `GET /api/bookings/me` | Logged in |
| `POST /api/bookings/:id/cancel` | Logged in, booking owner only |

## 4. Business rules (from the PDF)

1. **Unique event code.** No two events share a code. Creating or updating an event with a code already used by another event is rejected with a clear error.
2. **Ticket count.** A whole number with `1 ≤ tickets ≤ seatsAvailable`. Invalid requests are rejected with a clear error and seats available do not change.
3. **No booking after start.** Booking is allowed only before the event starts. It is rejected if the event has already started.
4. **Booking record.** Every successful booking stores the user, the event, the number of tickets, the total price (ticket price at booking time multiplied by tickets), the booking date and time, and a status (`CONFIRMED` or `CANCELLED`).
5. **Cancellation.** Only the user who made a booking can cancel it, and only before the event starts. Cancelling marks the booking `CANCELLED` and returns its tickets to seats available. A booking cannot be cancelled twice.

## 5. Gaps in the PDF and how they were resolved

### P1: First admin account
- A seed script (`backend/prisma/seed.ts`) creates the first admin from `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME` environment variables, hashed with the same password hasher the app uses.
- Public registration always creates `USER` accounts. The role is never read from the request.
- The seed also creates one demo regular user and a few upcoming sample events covering all four categories, with dates relative to when the seed runs.
- The seed is idempotent: accounts are created only if their email does not exist (an existing admin's password is never overwritten), and sample events only if their code does not exist.
- The README lists demo credentials, marked as demo only.

### P2: JWT expiry
- One JWT with a configurable expiry, `JWT_EXPIRES_IN`, default `8h`, validated at startup.
- The token contains only the user ID (`sub`) and `role`.
- A missing, invalid or expired token returns 401.
- When a protected request that sent a token returns 401, the frontend clears the session and redirects to `/login` with "Your session has expired, please log in again".
- A 401 `InvalidCredentials` from login only shows a login error on the form. It never clears the session.
- Known tradeoff: logout removes the frontend's copy of the token, but the token itself stays valid until it expires. A role change would also not take effect until the token expires (the app has no role change feature).

### P3: Past-dated events
- When an admin creates or updates an event, its start time must be strictly in the future. Otherwise: 400 `InvalidEventDetails`.
- An event that has already started is frozen. Updating it or adding seats returns 409 `EventAlreadyStarted`.
- Rescheduling an upcoming event that has bookings is allowed if the new time is in the future.
- An event that has already started and has no bookings can be deleted. An event with bookings can never be deleted (see ADR 003).

### P4: Maximum tickets per booking
- No cap beyond seats available. The rule stays exactly as specified: `1 ≤ tickets ≤ seatsAvailable`.
- The frontend ticket picker limits selection to between 1 and the event's current seats available. The backend remains the source of validation.

### P5: Frontend token storage
- The JWT and basic user info (id, name, email, role) are stored in `localStorage`, managed only by `AuthContext`. Storage access is wrapped in try/catch.
- The API client sends the token as `Authorization: Bearer <token>`.
- The session is cleared on logout, and when a protected request that sent a token returns 401 (see P2).
- The frontend role only controls what the UI shows. All authorization is enforced by the backend from the signed JWT.
- XSS mitigations: rely on React's default escaping, never use `dangerouslySetInnerHTML`, load no third-party or CDN scripts, keep the 8-hour expiry.
- Known tradeoff: a token in `localStorage` can be read by script if an XSS bug exists. httpOnly cookies with CSRF protection would be the production alternative.

## 6. Other decisions that affect behavior

| Topic | Decision | Where recorded |
|---|---|---|
| Deleting an event with any bookings | Rejected with 409 `EventHasBookings` | ADR 003 |
| Event codes | Trimmed and uppercased before saving and comparing | ADR 003 |
| Emails | Trimmed and lowercased before saving and login lookup | ADR 003 |
| Time zone shown to users | Asia/Kolkata for all display and input | ADR 003 |
| Currency | INR, single currency, amounts in paise in the API | ADR 003 |
| Login errors | One generic message for unknown email and wrong password | ADR 002 |
| Search filter validation | `minPrice` greater than `maxPrice`, or a from-date after the to-date, is rejected with 400 (validation error with `details`) | ADR 005 |
| My Bookings response | `GET /api/bookings/me` returns each booking with its event's name and start time, so the page can show the name and decide whether Cancel is available | ADR 005 |

## 7. Known limitations

- The admin events page uses `GET /api/events`, which returns upcoming events only, so past events cannot be edited or deleted from the UI.
- Logged out tokens stay valid until they expire (stateless JWT, no refresh or revocation).
- No per-user limit on total tickets across bookings.

## 8. Open items for later phases

| Item | Status |
|---|---|
| `GET /api/bookings/me` includes each booking's event name and start time | Resolved: recorded in section 6 and ADR 005 |
| Never use `dangerouslySetInnerHTML` | Resolved: rule in `primary_rules.md` section 8 |
| Add the naming conventions (ADR 004) to the Clean Code skill | Open: needs approval |
