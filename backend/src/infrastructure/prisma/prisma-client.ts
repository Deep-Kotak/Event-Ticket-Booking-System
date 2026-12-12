import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../../generated/prisma/client.js'

// Builds a PrismaClient backed by the pg driver adapter. In Prisma 7 the
// connection is supplied through the adapter, not through a datasource URL in
// the schema, so every caller passes the database URL explicitly.
export function createPrismaClient(databaseUrl: string): PrismaClient {
  const adapter = new PrismaPg({ connectionString: databaseUrl })
  return new PrismaClient({ adapter })
}
