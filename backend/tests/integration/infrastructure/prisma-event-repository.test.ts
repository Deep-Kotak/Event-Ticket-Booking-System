import { afterAll, beforeEach } from 'vitest'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import { PrismaEventRepository } from '../../../src/infrastructure/prisma/prisma-event-repository.js'
import { runEventRepositoryContract } from '../../support/contracts/event-repository-contract.js'
import { resetDatabase } from '../../support/reset-database.js'

const prisma = createPrismaClient(process.env.DATABASE_URL!)

beforeEach(async () => {
  await resetDatabase(prisma)
})

afterAll(async () => {
  await prisma.$disconnect()
})

runEventRepositoryContract(() => new PrismaEventRepository(prisma))
