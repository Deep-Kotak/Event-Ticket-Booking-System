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
