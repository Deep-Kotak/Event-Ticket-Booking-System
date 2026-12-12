import { defineConfig } from 'vitest/config'

// Two projects:
// - "unit": fast domain and application tests, run in parallel, no database.
//   passWithNoTests is a global Vitest option, so it is applied on the
//   test:unit script rather than here (there are no unit tests yet in Module 0).
// - "db": repository integration and API tests, run serially against the test
//   database. It loads .env.test with Node's built-in env-file support so the
//   test database connection is available (Prisma 7 does not load .env itself).
//
// Coverage goals are 85% lines and 80% branches. These are reporting goals, not
// enforced thresholds, so no coverage threshold is configured.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'db',
          include: ['tests/integration/**/*.test.ts', 'tests/api/**/*.test.ts'],
          fileParallelism: false,
          setupFiles: ['tests/support/load-test-env.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/server.ts', 'generated/**'],
    },
  },
})
