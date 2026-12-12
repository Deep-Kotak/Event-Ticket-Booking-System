# ADR 001: Technology Stack

Status: Accepted
Date: 2026-12-12

## Context

The kata requires a full stack ticket booking system: a REST API with a real database and JWT auth, a React and Tailwind SPA, strict TDD, and a reviewer-friendly local setup. The stack must stay minimal and be one I can explain and extend confidently in a live interview.

## Decision

| Area | Choice |
|---|---|
| Backend | Node.js, TypeScript, Express 5, PostgreSQL, Prisma 7 (pg driver adapter), JWT (jsonwebtoken), bcrypt, Zod |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router |
| Testing | Vitest, Supertest, React Testing Library, jsdom, @vitest/coverage-v8 |
| Hosting | Vercel (frontend), Render (backend), Neon (PostgreSQL) |

### Approved dependency list

| Group | Packages |
|---|---|
| Backend runtime | express, @prisma/client, @prisma/adapter-pg, pg, jsonwebtoken, bcrypt, zod |
| Backend dev | typescript, prisma, vitest, @vitest/coverage-v8, supertest, @types/node, @types/express, @types/jsonwebtoken, @types/bcrypt, @types/pg, @types/supertest |
| Frontend runtime | react, react-dom, react-router, tailwindcss, @tailwindcss/vite |
| Frontend dev | typescript, vite, @vitejs/plugin-react, @types/react, @types/react-dom, vitest, @vitest/coverage-v8, jsdom, @testing-library/react, @testing-library/dom |

`@testing-library/dom` is a required peer dependency of React Testing Library. React Router ships its own types. No other dependency may be added without explicit approval.

### Built-in replacements (no extra packages)

| Need | Solution |
|---|---|
| Environment variables | Node's built-in `.env` loading |
| Dev server restarts | `tsc` plus Node's `--watch` |
| API calls | Plain `fetch` in one API client module |
| Auth state | React Context |
| Local cross-origin requests | Vite dev proxy |
| Production cross-origin requests | Vercel rewrites to the Render API |
| Code quality | TypeScript strict mode |
| Local database | PostgreSQL installed locally, separate dev and test databases |

## Reasons

TypeScript on both sides reduces context switching and catches errors at compile time. Express keeps the architecture explicit, so business rules live in my own code rather than framework conventions. PostgreSQL gives transactions and unique constraints, which the booking and event code rules depend on. One test runner keeps the TDD loop fast and consistent. Neon is used because Render's free Postgres expires after 30 days, which would break the live link.

## Consequences

- Small, explainable dependency list and a fast feedback loop.
- Domain logic is framework independent and easy to unit test.
- Express gives no structure out of the box, so layering is my responsibility (ADR 002).
- Prisma 7 setup differs from most online examples. Follow the v7 docs only. Prisma 7 expects the project to use ES modules.
- Render's free tier sleeps after 15 minutes idle. The README will warn reviewers about a slow first request.

## Alternatives considered

| Alternative | Why not |
|---|---|
| NestJS | More structure, but more framework magic and boilerplate to explain |
| FastAPI | Strong option, but splits the stack across two languages |
| SQLite | Simpler setup, but weaker concurrency and less realistic |
| Render Postgres | Free tier expires after 30 days |
| Docker, ESLint, Prettier, helmet, cors, dotenv, tsx, TanStack Query | Not required. Replaced by the built-in alternatives above |
