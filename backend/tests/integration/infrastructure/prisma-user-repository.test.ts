import { afterAll, beforeEach } from 'vitest'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import { PrismaUserRepository } from '../../../src/infrastructure/prisma/prisma-user-repository.js'
import { runUserRepositoryContract } from '../../support/contracts/user-repository-contract.js'
import { resetDatabase } from '../../support/reset-database.js'

const prisma = createPrismaClient(process.env.DATABASE_URL!)

beforeEach(async () => {
  await resetDatabase(prisma)
})

afterAll(async () => {
  await prisma.$disconnect()
})

runUserRepositoryContract(() => new PrismaUserRepository(prisma))
