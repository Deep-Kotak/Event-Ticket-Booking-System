// Prisma 7 and Vitest do not load environment files automatically.
// The database test project reads its connection settings from .env.test,
// loaded here with Node's built-in env-file support before any test runs.
process.loadEnvFile('.env.test')
