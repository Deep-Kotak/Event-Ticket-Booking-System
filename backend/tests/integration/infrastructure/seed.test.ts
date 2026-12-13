import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { BcryptPasswordHasher } from '../../../src/infrastructure/auth/bcrypt-password-hasher.js'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import { PrismaEventRepository } from '../../../src/infrastructure/prisma/prisma-event-repository.js'
import { PrismaUserRepository } from '../../../src/infrastructure/prisma/prisma-user-repository.js'
import { runSeed } from '../../../src/infrastructure/prisma/seed.js'
import { FIXED_NOW } from '../../support/builders.js'
import { FixedClock } from '../../support/fixed-clock.js'
import { resetDatabase } from '../../support/reset-database.js'

const prisma = createPrismaClient(process.env.DATABASE_URL!)
const userRepository = new PrismaUserRepository(prisma)
const eventRepository = new PrismaEventRepository(prisma)
const passwordHasher = new BcryptPasswordHasher()
const clock = new FixedClock(FIXED_NOW)

const ACCOUNTS = {
  admin: {
    name: 'Administrator',
    email: '  Admin@Example.COM ',
    password: 'AdminPassword123!',
  },
  demoUser: {
    name: 'Demo User',
    email: 'demo@example.com',
    password: 'DemoPassword123!',
  },
}

function runTestSeed() {
  return runSeed({
    userRepository,
    eventRepository,
    passwordHasher,
    clock,
    accounts: ACCOUNTS,
  })
}

beforeEach(async () => {
  await resetDatabase(prisma)
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('runSeed', () => {
  it('creates the admin with role ADMIN whose password verifies, and the demo user with role USER', async () => {
    const summary = await runTestSeed()

    const admin = await userRepository.findByEmail('admin@example.com')
    const demoUser = await userRepository.findByEmail('demo@example.com')
    expect(admin).not.toBeNull()
    expect(admin?.role).toBe('ADMIN')
    await expect(
      passwordHasher.compare('AdminPassword123!', admin!.passwordHash),
    ).resolves.toBe(true)
    expect(demoUser).not.toBeNull()
    expect(demoUser?.role).toBe('USER')
    expect(summary.usersCreated).toBe(2)
  })

  it('creates upcoming sample events covering all four categories and one sold-out event', async () => {
    const summary = await runTestSeed()

    const events = await eventRepository.search({}, FIXED_NOW)
    expect(summary.eventsCreated).toBe(6)
    expect(events).toHaveLength(6)
    expect(events.every((event) => event.startsAt > FIXED_NOW)).toBe(true)
    const categories = new Set(events.map((event) => event.category))
    expect(categories).toEqual(
      new Set(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
    )
    const soldOut = events.filter((event) => event.seatsAvailable === 0)
    expect(soldOut).toHaveLength(1)
  })

  it('creates no duplicates on a second run and reports 0 created', async () => {
    await runTestSeed()

    const secondSummary = await runTestSeed()

    expect(secondSummary).toEqual({ usersCreated: 0, eventsCreated: 0 })
    expect(await prisma.user.count()).toBe(2)
    expect(await prisma.event.count()).toBe(6)
  })

  it('leaves an existing admin password unchanged', async () => {
    const originalHash = 'existing-custom-bcrypt-hash'
    await userRepository.create({
      name: 'Existing Admin',
      email: 'admin@example.com',
      passwordHash: originalHash,
      role: 'ADMIN',
    })

    await runTestSeed()

    const admin = await userRepository.findByEmail('admin@example.com')
    expect(admin?.passwordHash).toBe(originalHash)
  })
})
