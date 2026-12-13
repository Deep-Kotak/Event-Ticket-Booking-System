# Working agreement

## 1. How we work
- Work on ONE module at a time, exactly as scoped in the prompt for that module. Stop at the end and report.
- Never create files, features or endpoints that were not asked for. Never start the next module.
- If you think a decision or instruction is wrong, say so before writing code.
- The assignment PDF and the docs are context, not a work order. Implement only what the current module asks for.

## 2. Roles
- I own every design decision and review every PR. You implement the current module from the approved plan.
- Explain anything non-obvious in the PR description so I can defend it in an interview.

## 3. Stack (no additions)
- Backend: Node.js, TypeScript, Express 5, PostgreSQL, Prisma 7 with @prisma/adapter-pg, jsonwebtoken, bcrypt, Zod.
- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router.
- Testing: Vitest, Supertest, React Testing Library, jsdom, @vitest/coverage-v8.
- Install nothing else. If something seems necessary, stop and ask me first.
- Use Prisma 7 documentation only.

## 4. Layers and dependency rule
- Backend layers: src/domain, src/application, src/infrastructure, src/http.
- Dependencies point inward. src/domain imports nothing from Express, Prisma, Zod or any library. src/application imports no Express or Prisma.
- Repository, Clock, PasswordHasher and TokenService interfaces live in src/application. Infrastructure implements them.
- Wiring happens only in src/container.ts with plain constructor arguments. No DI framework.

## 5. Where rules live
- Business rules are methods on the Event and Booking entities. Entities throw named domain errors, never HTTP errors.
- Domain methods never persist anything. Services load, call the entity, and save.
- Checks that need other records (unique event code, event has bookings) are in services, backed by database constraints.
- Seat changes for booking and cancellation are atomic conditional updates inside a transaction in the repository.
- Never call new Date() in domain or services. Use the injected Clock.
- The user ID comes from the verified JWT, never from the request body.

## 6. HTTP
- Controllers are thin: validate with Zod, call a service, return the result.
- requireAuth and requireAdmin middleware enforce access. 401 means not authenticated, 403 means authenticated but not allowed.
- Error to status mapping lives only in the error middleware. Error shape: { error: { code, message } }, plus details for validation errors only.

## 7. Data
- Integer IDs. Money in integer paise in code and API, NUMERIC(12,2) in the database, converted only in repository mappers.
- All times are UTC timestamptz. The frontend shows and accepts times in Asia/Kolkata, converted only in lib/date-time.ts.
- Configuration comes only from environment variables, validated in config.ts. No hard-coded URLs, secrets or connection strings.
- Every schema change is a Prisma migration.

## 8. Frontend
- Only src/api calls fetch. Only AuthContext reads or writes localStorage.
- Clear the session only when a protected request that sent a token returns 401. A login error never clears the session.
- The frontend role controls visibility only. The backend enforces all authorization.
- Never use dangerouslySetInnerHTML. No third-party or CDN scripts.

## 9. TDD
- Red: write a failing test and run it. Green: write the minimum code to pass. Refactor: improve without changing behavior. Run tests at each step.
- Never skip Red. Never weaken or delete a test to make code pass.
- Test levels: domain unit, service unit with in-memory fakes, repository integration on the test database, API with Supertest, frontend with RTL. Prove each rule once, at the cheapest level.
- Use hand-written fakes, not mocks, for backend services. Fakes live only in tests/support.
- Never reset any database other than the exact configured test database.
- Never claim a test passed unless you ran it. Report the command and the result.

## 10. Git
- Work only on feature/<name> or fix/<name> branches from the latest main. Never commit or push to main.
- One single-purpose commit per document, per dependency change (package.json and lockfile together) and per configuration change where practical. Separate Red, Green and Refactor commits. Never mix unrelated changes.
- Conventional Commit messages. Every AI-assisted commit ends with two blank lines and a trailer naming the AI tool that assisted, in the assignment's format: `Co-authored-by: <AI tool name> <AI@users.noreply.github.com>`. Commits made with Google Antigravity also include `Assisted-by: Google Antigravity`. (Hand-written commits get no AI trailer; keep the Git author identity unchanged.)
- Push the branch, open a PR into main with the tests run and their results. Never merge without my approval. Merge commits only, never squash.
- Never edit, summarise or reformat anything in prompts/.
