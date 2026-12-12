import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Prisma 7 does not load .env automatically. For local development commands
// (prisma generate, prisma migrate dev) we load .env here so DATABASE_URL is
// available. We only do this when DATABASE_URL is not already set, so commands
// that set it themselves — such as db:migrate:test using --env-file=.env.test —
// keep their own database and are never pointed at the development database.
if (!process.env.DATABASE_URL && existsSync('.env')) {
  process.loadEnvFile('.env')
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  // Prisma 7 reads the Migrate/introspection connection URL from here, not from
  // the schema's datasource block. The runtime client uses @prisma/adapter-pg.
  datasource: {
    url: process.env.DATABASE_URL,
  },
})
