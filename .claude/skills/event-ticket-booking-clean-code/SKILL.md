---
name: event-ticket-booking-clean-code
description: Clean Code, SOLID, TDD and architecture rules for the Event Ticket Booking System (Express 5 + Prisma 7 + PostgreSQL API, React + Vite + Tailwind SPA, Vitest). Use for any task in this project that writes, tests, debugs, reviews or refactors code, including Event and Booking entities, services, repositories, controllers, Zod schemas, auth middleware, React components and tests.
---

# Event Ticket Booking: Clean Code Rules

These rules apply to every coding, testing, debugging, review and refactoring task in this repository. Explicit user instructions and finalized project decisions always win over this skill. If a rule here conflicts with one, follow the user and point out the conflict.

## 1. Architecture (backend)

| Layer | Folder | Owns | Must not |
|---|---|---|---|
| HTTP | `http/` | Routes, thin controllers, auth middleware, Zod schemas, mapping domain errors to HTTP status codes | Contain business rules or Prisma calls |
| Application | `application/` | Services (use cases), repository interfaces, `Clock` interface | Import Express or Prisma |
| Domain | `domain/` | `Event` and `Booking` entity classes, domain errors, business rules | Import Express, Prisma, Zod or anything HTTP |
| Infrastructure | `infrastructure/` | Prisma repositories implementing application interfaces, row to entity conversion, transactions | Contain business decisions |

- Dependencies point inward: `http` → `application` → `domain`. `infrastructure` implements `application` interfaces.
- Wire dependencies with plain constructor arguments in one composition file. No DI container.
- Only two entity classes: `Event` and `Booking`. No inheritance, no base classes, no extra value object classes. Category and booking status are TypeScript union types.
- Entities validate on creation, so an invalid entity cannot exist.
- Never call `new Date()` inside domain or services. Take time from the injected `Clock`.
- The authenticated user ID comes from the JWT (via middleware), never from the request body. Pass it controller → service → domain.

Where each business rule lives, and the required atomic patterns for booking and cancellation, are in `references/rule-placement.md`. Read it before writing or reviewing any booking, cancellation, seat or event code logic.

## 2. Clean Code

**Naming**
- Intention-revealing, pronounceable names: `seatsAvailable`, `createBooking`, `assertNotStarted`.
- No single-letter variables (loop indexes excepted) and no cryptic abbreviations (`evt`, `bkg`, `qty`).
- Use the domain's words consistently: event, booking, tickets, seats available, event code.

**Functions and methods**
- One responsibility each. Aim for under 20 lines; treat it as a signal to extract, not a hard limit.
- Three parameters or fewer. Group related values into an object when more are needed.
- Name by what it does: `cancelBooking`, not `handle` or `process`.

**Comments**
- Code should explain *what*. Comments explain *why* (for example why seat updates use a conditional update).
- No commented-out code, no comments restating the line below, no stale comments.

**Structure**
- Follow the agreed folder structure. Group related code together.
- No duplication: extract when the same logic appears twice with the same reason to change.
- No abstraction without a current need. Do not add interfaces, factories or layers just to show a pattern.

**Error handling**
- Never swallow or silently ignore an error. No empty `catch`.
- Domain throws named domain errors (for example `InvalidTicketCount`, `InsufficientSeats`, `EventAlreadyStarted`, `NotBookingOwner`, `BookingAlreadyCancelled`, `DuplicateEventCode`) with useful context in the message.
- Design errors for their callers: one error type per distinct case a caller handles differently.
- Map domain errors to HTTP status codes in one place in the HTTP layer. Express 5 forwards async errors to error middleware, so no try/catch wrappers in controllers.
- Infrastructure translates database errors it understands (for example a unique constraint violation on event code) into domain errors. Unknown errors propagate.

## 3. SOLID (applied, not demonstrated)

- **SRP**: controllers translate HTTP, services coordinate, entities decide, repositories persist.
- **OCP**: add behavior with new methods or services instead of growing condition chains.
- **LSP**: in-memory fake repositories and Prisma repositories must behave the same way for the same interface, including errors. Fakes that skip rules make tests lie.
- **ISP**: keep repository interfaces small and specific to what services use (`EventRepository`, `BookingRepository`).
- **DIP**: services depend on application interfaces, never on Prisma directly.

If applying a principle would add an abstraction with no current use, do not add it.

## 4. TDD workflow

For every feature or rule change:

1. **RED**: write one failing test for the next behavior. Run it and confirm it fails for the expected reason. Say why the test matters.
2. **GREEN**: write the minimum code to pass. Run the relevant tests.
3. **REFACTOR**: improve names and structure without changing behavior. Run all relevant tests again.

- Never skip RED. Never change or weaken a test to make wrong code pass.
- Build inside out: domain unit tests → service tests with in-memory fakes → Prisma repository integration tests against the test database → Supertest API tests.
- Each stage is a separate, small commit (see section 7).

**Test quality (FIRST)**
- Fast (domain and service tests touch no database), Independent (no shared mutable state, reset the test database between integration tests), Repeatable (fixed `Clock`, no real time or randomness), Self-validating (assertions, no manual checks), Timely (written before the code).
- One logical assertion per test. Cover the normal case, edges (0, 1, exactly seats available, one more than available) and error cases.
- Test names read as behavior: `rejects booking when tickets exceed seats available`.
- Test behavior through public methods. Do not assert on private details or mock Prisma.
- Frontend: React Testing Library, query by role and label, test what the user sees (Book disabled when sold out or started, Cancel shown only when cancellable).

## 5. Review and refactoring workflow

Before refactoring:
1. Inspect the relevant files.
2. List Clean Code and SOLID violations with file and line.
3. Explain why each matters.
4. Propose a small, incremental plan.
5. Wait for approval when the change involves a design decision.

Do not refactor unrelated code.

After any implementation, check: naming, function responsibilities, layer placement, SOLID, error handling, test quality. Run the relevant tests and report remaining issues honestly.

## 6. Technology restrictions

Use only the finalized stack:
- Backend: Node.js, TypeScript, Express 5, PostgreSQL, Prisma 7 (pg driver adapter), jsonwebtoken, bcrypt, Zod
- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router
- Testing: Vitest, Supertest, React Testing Library, jsdom, @vitest/coverage-v8
- Deployment: Vercel, Render, Neon PostgreSQL

Use built-in alternatives instead of extra packages: Node's built-in `.env` loading, `tsc` + `node --watch`, plain `fetch` in one API client, React Context for auth, Vite proxy locally, Vercel rewrites in production.

Do not add NestJS, Redux, TanStack Query, Docker, ESLint, Prettier, helmet, cors, dotenv, tsx or any other dependency. If one seems genuinely necessary, explain its purpose and wait for explicit approval before adding or installing it. Follow Prisma 7 documentation only; older Prisma setup examples are wrong for this project.

## 7. Git and change safety

- Small, focused changes. Never modify unrelated files.
- Work only on `feature/<name>` or `fix/<name>` branches created from the latest `main`. Never commit or push to `main`.
- Keep commits small and single-purpose: one commit per document or meaningful document update, one commit per dependency change (`package.json` and lockfile together), separate commits for configuration changes where practical, and separate Red (`test:`), Green (`feat:` or `fix:`) and Refactor (`refactor:`) commits for features. Never combine unrelated changes.
- Use Conventional Commit messages (`test:`, `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).
- Every AI-assisted commit ends with two blank lines and a trailer naming the AI tool that assisted, in the assignment's format: `Co-authored-by: <AI tool name> <AI@users.noreply.github.com>`. Commits made with Google Antigravity also include `Assisted-by: Google Antigravity`. Hand-written commits must not receive an AI attribution trailer; keep the Git author identity unchanged.
- Push the branch and open a PR into `main` listing the tests run and their results.
- Merge only after explicit user approval, using a merge commit (never squash). After merging, update local `main` before creating the next branch.
- Never edit, summarise or reformat files in `prompts/`. They hold raw AI chat exports and must stay unedited.
- Never claim tests passed unless they were run and passed in this session. Report the command and the result.

## 8. Definition of done

A task is done only when all are true:
1. Names are clear and meaningful.
2. Functions are small and focused.
3. Responsibilities are separated by layer.
4. Errors are handled, never swallowed, and mapped in the HTTP layer.
5. Business rules sit where `references/rule-placement.md` says.
6. Relevant tests were added first and are passing.
7. Existing tests still pass.
8. Code follows the agreed architecture and folder structure.
9. No unapproved dependencies were added.
10. Docs (README, ADRs) are updated if behavior or setup changed.
