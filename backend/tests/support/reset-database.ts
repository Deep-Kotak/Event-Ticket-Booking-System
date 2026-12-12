import type { PrismaClient } from '../../generated/prisma/client.js'

// Pure guard: throws unless the connected database is exactly the configured
// test database and that name ends with _test. Keeping it separate from the
// truncation makes the safety rule easy to test without a database.
export function assertIsConfiguredTestDatabase(
  actualName: string | undefined,
  configuredName: string | undefined,
): void {
  if (!configuredName) {
    throw new Error('Refusing to reset: TEST_DATABASE_NAME is not set.')
  }
  if (!configuredName.endsWith('_test')) {
    throw new Error(
      `Refusing to reset: configured database "${configuredName}" does not end with _test.`,
    )
  }
  if (actualName !== configuredName) {
    throw new Error(
      `Refusing to reset: connected to "${actualName}", not the configured test database "${configuredName}".`,
    )
  }
}

// Empties the test database for an isolated test. It checks the live connection
// first and refuses to touch anything that is not the configured test database.
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  const rows =
    await prisma.$queryRaw<{ current_database: string }[]>`SELECT current_database()`
  assertIsConfiguredTestDatabase(
    rows[0]?.current_database,
    process.env.TEST_DATABASE_NAME,
  )
  await prisma.$executeRawUnsafe(
    'TRUNCATE "Booking", "Event", "User" RESTART IDENTITY CASCADE',
  )
}
