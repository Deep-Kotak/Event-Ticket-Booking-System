# ADR 005: Testing Strategy, Git Workflow and AI Usage

Status: Accepted
Date: 2026-12-12

## Context

The assignment assesses TDD through the commit history, expects high coverage with meaningful tests, requires AI co-author trailers on AI-assisted commits, and requires the complete, unedited AI chat history in `prompts/`. This ADR records how tests are written and run, how work moves through Git, and how AI usage is recorded.

## Part 1: Testing strategy

### T1: Test levels (test pyramid)

| Level | Folder | Real | Faked | Responsible for |
|---|---|---|---|---|
| Domain unit | `backend/tests/unit/domain/` | `Event`, `Booking` | Nothing (`now` is passed in) | Every business rule, allowed and rejected cases |
| Service unit | `backend/tests/unit/application/` | Services, entities | Repositories (in-memory), Clock, PasswordHasher, TokenService | Coordination, not-found errors, duplicate code and has-bookings checks, email normalization, auth behavior |
| Repository integration | `backend/tests/integration/infrastructure/` | Prisma, test database | Nothing | Atomic seat updates, race cases, database error translation, paise and decimal mapping, UTC mapping, search queries |
| API | `backend/tests/api/http/` | Express app, middleware, services, Prisma, test database | Clock only (`FixedClock`) | Routes, auth (401), admin and ownership (403), validation (400 with `details`), status codes, response shapes |
| Frontend | Next to each component | Components, RTL, jsdom | API module functions, `fetch` | What users see and can do |

No-overlap rule: each rule is proven once, at the cheapest level. API tests check each kind of error once (status and `error.code`), not every way it can occur.

Frontend 401 handling has two distinct cases, each tested:
- A 401 from a protected request that sent a token clears the session and redirects to `/login`.
- A 401 `InvalidCredentials` from login shows a form error and never touches the session.

Test counts are guidance, not targets.

### T2: Build order

Inside out, one feature slice at a time. Inside each slice: domain, then service, then repository, then API, skipping levels the slice does not need. Every behavior follows Red, Green, Refactor.

| Slice | Content |
|---|---|
| 0 | Test setup (Vitest, test database reset helper) |
| 1 | Event entity: creation, normalization, future start time, update and add seats rules |
| 2 | Booking creation rules (`event.createBooking`) |
| 3 | Booking cancellation rules (`booking.cancel`) |
| 4 | Auth: register, login, JWT, `requireAuth`, `requireAdmin`, error middleware |
| 5 | Event management (admin): create, update, delete, add seats |
| 6 | Event browsing: upcoming list and search |
| 7 | Booking tickets, including the atomic seat decrease |
| 8 | My bookings and cancellation, including the atomic double-cancel protection |
| 9 | Seed script |
| 10 | Frontend: `lib/`, API client, auth, then pages and components by feature |

Event update and add-seats domain rules are tested in Slice 1. Later slices test only their service, repository and API integration.

### T3: Test database and test data

- A separate local PostgreSQL test database (for example `event_ticket_booking_test`), configured in `backend/.env.test` and loaded with Node's built-in env-file support.
- Before resetting, the helper checks the live connection with `SELECT current_database()`. The result must exactly equal `TEST_DATABASE_NAME` and must end with `_test`. Otherwise it throws and changes nothing.
- All tables are emptied and IDs restarted before each integration and API test.
- Migrations are applied to the test database with `prisma migrate deploy` before database tests run.
- Unit tests run in parallel. Integration and API tests run one file at a time.
- Race tests fire two repository calls together with `Promise.all` and assert exactly one succeeds.
- Test data comes from small builder functions in `tests/support/` with defaults relative to the fixed clock. Each test overrides only the values it cares about.

### T4: Test doubles

- Backend service tests use hand-written fakes, not mocks: `InMemoryUserRepository`, `InMemoryEventRepository`, `InMemoryBookingRepository`, `FixedClock`, `FakePasswordHasher`, `FakeTokenService`.
- In-memory repositories honor the same conditions as the Prisma ones (insufficient seats, already cancelled, duplicate code, event has bookings).
- Shared repository contract tests are defined in `tests/support/contracts/` and run against both implementations: against Prisma in `tests/integration/infrastructure/`, against the fakes in `tests/unit/application/`.
- Fakes live only in `tests/support/`. The build covers only `src/`, and `container.ts` wires only real implementations.
- API tests use real Prisma, bcrypt and JWT. The `insertUser` builder reuses a password hash computed once per test run to keep tests fast.
- Frontend tests mock `api/` module functions with Vitest's built-in module mocking, and stub `fetch` with Vitest's built-in global stubbing when testing `api/client.ts`.

### T5: Frontend test scope

| File | Behaviors tested |
|---|---|
| `lib/date-time` | UTC shown in IST; IST input converted to UTC; date range bounds at 00:00 and 23:59:59.999 IST |
| `lib/money` | Paise shown as rupees; rupee input converted to paise |
| `api/client` | Bearer header; error responses become `ApiError` with `details`; the two 401 cases |
| `RequireAuth` | Logged-out users go to `/login`; a `USER` cannot open `/admin/events` |
| `LoginPage` | `InvalidCredentials` shows a form error; session untouched |
| `RegisterPage` | Validation `details` appear next to the right fields |
| `EventCard` | Book disabled when sold out, disabled when started, enabled otherwise |
| `BookTicketsForm` | Picker allows only 1 to seats available; confirming calls the book API |
| `EventFilters` | Submitting sends the chosen filters |
| `BookingCard` | Cancel shown only for a confirmed booking whose event has not started |
| `MyBookingsPage` | Lists bookings; cancelling updates the status |
| `EventForm`, `AdminEventsPage` | Submitting creates an event; API errors are shown |

Not tested on their own: styling, `Layout`, `Header` visuals, `NotFoundPage`, simple `ui/` components.

### T6: Coverage and test report

| App | Lines | Branches |
|---|---|---|
| Backend | 85% | 80% |
| Frontend | 70% | 60% |

These are planning goals reported in the test report, not enforced thresholds. Generated Prisma code, `server.ts`, `main.tsx` and type-only files are excluded.

The README "Test report" section contains the pass and fail summary and the coverage table for both apps, with a terminal screenshot in `docs/screenshots/`. Coverage HTML output is not committed.

### T7: Test style

- `describe` names the unit and method; `it` states the behavior (`it("rejects booking when the event has already started")`).
- Arrange, Act, Assert, separated by blank lines.
- One behavior per test; `it.each` for the same rule with different inputs.
- No conditionals or loops in tests.
- Domain and service tests assert error types (`toThrow(InsufficientSeats)`). API tests assert status and `error.code`.
- Frontend tests query by role, label or text and use RTL's built-in `fireEvent`.
- No snapshot tests. No tests of private methods.

### Search validation (decided during test planning)

`GET /api/events/search` rejects `minPrice` greater than `maxPrice`, and a from-date after the to-date, with a 400 validation error including `details`.

### My Bookings response (decided during test planning)

`GET /api/bookings/me` returns only the authenticated user's bookings, each with its event's name and start time.

### Per-slice test checklist

Each line is one behavior. "(each)" marks a table-driven test.

**Slice 0: Test setup**
- Reset helper refuses a database that is not exactly the configured test database
- Reset helper refuses a name without the `_test` suffix
- Reset helper empties all tables and restarts IDs

**Slice 1: Event entity**
- Creates an event from valid details
- Trims and uppercases the event code
- Rejects a missing name, venue or code (each) [InvalidEventDetails]
- Rejects an unknown category [InvalidEventDetails]
- Rejects a negative ticket price [InvalidEventDetails]
- Rejects negative or non-whole seats (each) [InvalidEventDetails]
- Rejects a start time equal to now or in the past (each) [InvalidEventDetails]
- Updates the details of an upcoming event
- Rejects an update that moves the start time to the past [InvalidEventDetails]
- Rejects an update to an event that has already started [EventAlreadyStarted]
- Adds seats to an upcoming event
- Rejects adding 0, negative or decimal seats (each) [InvalidSeatCount]
- Rejects adding seats to an event that has already started [EventAlreadyStarted]
- `fromPersistence` loads a past event without the date check

**Slice 2: Booking creation**
- Creates a CONFIRMED booking with user, event, tickets and booked at = now
- Total price = ticket price × tickets
- Accepts tickets exactly equal to seats available
- Rejects 0, -1 and 2.5 tickets (each) [InvalidTicketCount]
- Rejects more tickets than seats available [InsufficientSeats]
- Rejects booking a sold-out event [InsufficientSeats]
- Rejects booking at or after the start time (each) [EventAlreadyStarted]
- Does not change the event's seats in memory

**Slice 3: Booking cancellation**
- Owner cancels a confirmed booking before the event starts; status becomes CANCELLED
- Rejects a requester who is not the owner [NotBookingOwner]
- Rejects cancelling an already cancelled booking [BookingAlreadyCancelled]
- Rejects cancelling at or after the start time (each) [EventAlreadyStarted]

**Slice 4: Auth**
- Service: register creates a USER with a hashed password; normalizes the email; ignores any role sent; rejects a duplicate email in any case [EmailAlreadyRegistered]; login returns a token and the user; login normalizes the email; unknown email or wrong password give the same error (each) [InvalidCredentials]
- User repository contract: saves and finds by email; duplicate email translated to [EmailAlreadyRegistered]
- Infrastructure: bcrypt hash and compare round trip, wrong password fails; JWT verifies to the same `sub` and role, tampered or expired token rejected
- API: register 201 with no password hash in the response; register 400 with `details`; register 409; login 200 with token; login 401 `INVALID_CREDENTIALS`; unexpected error 500 with a generic message

**Slice 5: Event management**
- Service: create saves; duplicate code [DuplicateEventCode]; update of unknown event [EventNotFound]; update to another event's code [DuplicateEventCode]; update keeping its own code allowed; delete with bookings [EventHasBookings]; delete of unknown event [EventNotFound]; add seats saves
- Event repository contract: saves and finds; duplicate code translated [DuplicateEventCode]; delete blocked by foreign key translated [EventHasBookings]; seats incremented atomically
- Prisma only: paise and decimal round trip; UTC start time round trip
- API: POST 201 admin, 401 no token, 403 user, 400 `details`, 409 `DUPLICATE_EVENT_CODE`; PUT 200, 404, 409 `EVENT_ALREADY_STARTED`; DELETE 204, 409 `EVENT_HAS_BOOKINGS`; add seats 200, 400 `INVALID_SEAT_COUNT`

**Slice 6: Event browsing**
- Repository: only upcoming events, ordered by start time; name contains (case-insensitive); venue contains; category; date range inclusive; price range in paise; combined filters
- API: GET /events 200 upcoming, 401 no token; search 200 filtered; search 400 for invalid filters (bad date, min greater than max)

**Slice 7: Booking tickets**
- Service: books by loading the event and saving the booking; unknown event [EventNotFound]
- Booking repository contract: reserve decreases seats and saves the booking; insufficient seats rejects and saves nothing [InsufficientSeats]
- Prisma only: two simultaneous bookings for the last seats give exactly one success; seats never negative
- API: 201 with `totalPricePaise`; 400 `INVALID_TICKET_COUNT`; 409 `INSUFFICIENT_SEATS` with seats unchanged; 409 `EVENT_ALREADY_STARTED`; 404; 401

**Slice 8: My bookings and cancellation**
- Service: lists only the user's own bookings with event name and start time; cancel of unknown booking [BookingNotFound]
- Booking repository contract: cancel and release restores seats; a second cancel is rejected and seats are restored once [BookingAlreadyCancelled]
- Prisma only: two simultaneous cancels give exactly one success; seats restored once
- API: GET /bookings/me 200 with only own bookings and event summary; cancel 200; 403 `NOT_BOOKING_OWNER`; 409 `BOOKING_ALREADY_CANCELLED`; 409 `EVENT_ALREADY_STARTED`; 404

**Slice 9: Seed**
- Creates the admin, the demo user and future sample events in all four categories
- A second run creates no duplicates
- An existing admin's password is left unchanged

**Slice 10: Frontend**
- The T5 list above

## Part 2: Git workflow

### Branches and pull requests

1. `main` is the stable branch. No direct commits or pushes to `main`. Branch protection requires a pull request.
2. Every feature or fix gets its own branch from the latest `main`: `feature/<name>` or `fix/<name>`.
3. Implement and test on the branch, following Red, Green, Refactor.
4. Push the branch and open a PR into `main`. The PR description lists what changed, the tests run and their results.
5. Review the changes and run the relevant tests before merging.
6. Merge only after explicit approval, using a merge commit. Never squash, so the Red, Green, Refactor history stays visible on `main`.
7. After merging, update local `main` and create the next branch from it.

The repository was created on GitHub with an initial README commit, so `main` never receives a direct commit.

### Commit rules

| Change | Rule |
|---|---|
| New document | One commit per file |
| Meaningful document update | Its own commit |
| Dependencies | One commit per dependency change, with `package.json` and the lockfile together |
| Configuration | Separate commit per configuration change where practical |
| Features | Separate Red (`test:`), Green (`feat:` or `fix:`) and Refactor (`refactor:`) commits |
| Always | Never combine unrelated changes. Conventional Commit messages |

Every AI-assisted commit has a short body saying how AI helped, two blank lines, and a trailer naming the AI tool that assisted, in the assignment's format: `Co-authored-by: <AI tool name> <AI@users.noreply.github.com>`. Commits made with Google Antigravity also include `Assisted-by: Google Antigravity`. (Hand-written commits get no AI trailer; keep the Git author identity unchanged.)

### Branch plan

| Module | Branch | Content |
|---|---|---|
| 0 | `feature/project-setup` | Documents, skills, both apps scaffolded, schema and migration, Slice 0 |
| 1 | `feature/event-entity` | Slice 1 |
| 2 | `feature/booking-creation-rules` | Slice 2 |
| 3 | `feature/booking-cancellation-rules` | Slice 3 |
| 4 | `feature/auth` | Slice 4 |
| 5 | `feature/event-management` | Slice 5 |
| 6 | `feature/event-browsing` | Slice 6 |
| 7 | `feature/ticket-booking` | Slice 7 |
| 8 | `feature/my-bookings-cancellation` | Slice 8 |
| 9 | `feature/seed-data` | Slice 9 |
| 10 | `feature/frontend-foundation` | `lib/`, API client, AuthContext, RequireAuth, login and register |
| 11 | `feature/frontend-events-booking` | Events page, filters, booking |
| 12 | `feature/frontend-my-bookings` | My Bookings and cancel |
| 13 | `feature/frontend-admin` | Admin events page and forms |
| 14 | `feature/submission-docs` | README, screenshots, test report, "My AI Usage", `prompts/` |

## Part 3: AI usage and implementation workflow

### Roles

- Claude (claude.ai chat) acts as the implementation planner: it proposes options, and I decide each one. For each module it writes the plan and a complete Claude Code prompt.
- Claude Code acts as the developer: it implements one module at a time from the approved prompt, on the module's feature branch, test first.
- From Module 10, Google Antigravity also acts as the developer, under the same rules.
- I review every module's output and PR and approve each merge. The next module starts only after I approve the current one.

The rules Claude Code follows are in `CLAUDE.md`, `primary_rules.md` and the two project skills.

### AI chat history (`prompts/`)

| Item | Rule |
|---|---|
| Content | The complete conversation content of every session, as an unedited export or a complete copy. Nothing summarised, edited or converted. A link alone is never enough |
| claude.ai chats | The complete conversation preserved in a file named for the session (for example `2026-12-12_claude-ai_planning.md`): either that conversation's own record taken unchanged from the claude.ai data export, or a complete copy of the whole conversation. A public share link may be added in the same file as a reference, but never replaces the conversation content |
| Claude Code sessions | The raw session `.jsonl` file, copied unchanged |
| Fallback | If a tool cannot export, a complete pasted copy of the conversation in a file named after the tool |
| Avoid | Committing an account-wide data export, which includes unrelated conversations. Only the assignment's own conversations go into `prompts/` |
| Naming | `YYYY-MM-DD_tool_purpose` |
| Redaction | Only credentials, personal information and local file paths, each replaced with `[REDACTED]` |
| Timing | Sessions are tracked as work happens and exported on `feature/submission-docs`. The session still running at that point is exported after it ends and added in one final small docs PR |

### Supplementary decision log (`PROMPTS.md`)

- Maintained with the `prompt-log` skill as a curated record of key prompts, corrections and decisions.
- It supplements `prompts/` and never replaces it. Its header states that the complete, unedited history is in `prompts/`.
- Updated once per module in its own docs commit.

### README "My AI Usage"

- Tools used and what each was used for.
- How they were used: planning in claude.ai with every decision made by me, implementation by Claude Code test first on feature branches, every PR reviewed and approved by me.
- An index of sessions (tool, date, file in `prompts/`).
- A reflection on how AI affected the workflow, written in my own words.

Before submission: every AI-assisted commit has the trailer, and every session listed in the README exists in `prompts/`.

## Consequences

- The commit history shows Red, Green and Refactor for every behavior, preserved on `main` by merge commits.
- Fast unit tests keep the TDD loop short; database behavior is still proven against real PostgreSQL.
- About fifteen small PRs, each a reviewable unit.
- The AI usage record is complete and honest: raw history in `prompts/`, decisions in `PROMPTS.md`, trailers on commits.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Testing trophy or API tests only | Slow TDD loop and weak evidence of domain TDD |
| Browser end-to-end tests | Needs a tool outside the approved stack; a manual smoke check covers it |
| SQLite or mocked Prisma for tests | Different engine behavior, or no proof of SQL behavior |
| Transaction rollback per test | Conflicts with repository transactions and makes race tests impossible |
| Mocks instead of fakes | Tests coupled to implementation details |
| A single `main` branch | Replaced by feature branches and PRs for reviewability |
| Squash merges | Would erase the Red, Green, Refactor history |
| Enforced coverage thresholds | Kept as reporting goals to avoid chasing numbers |
