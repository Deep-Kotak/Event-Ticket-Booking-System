import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import {
  assertIsConfiguredTestDatabase,
  resetDatabase,
} from '../../support/reset-database.js'

const STARTS_AT = new Date('2027-01-01T00:00:00.000Z')

describe('assertIsConfiguredTestDatabase', () => {
  it('refuses when the connected database is not the configured test database', () => {
    expect(() =>
      assertIsConfiguredTestDatabase(
        'event_ticket_booking_dev',
        'event_ticket_booking_test',
      ),
    ).toThrow()
  })

  it('refuses when the configured name does not end with _test', () => {
    expect(() =>
      assertIsConfiguredTestDatabase(
        'event_ticket_booking_dev',
        'event_ticket_booking_dev',
      ),
    ).toThrow(/_test/)
  })
})

describe('resetDatabase', () => {
  const prisma = createPrismaClient(process.env.DATABASE_URL ?? '')

  beforeEach(async () => {
    await resetDatabase(prisma)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('empties every table and restarts identities so the next user is id 1', async () => {
    const user = await prisma.user.create({
      data: { name: 'Seed', email: 'seed@example.test', passwordHash: 'x' },
    })
    const event = await prisma.event.create({
      data: {
        code: 'SEED1',
        name: 'Seed Event',
        venue: 'Hall',
        category: 'CONCERT',
        startsAt: STARTS_AT,
        ticketPrice: '100.00',
        seatsAvailable: 10,
      },
    })
    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: '200.00',
        status: 'CONFIRMED',
        bookedAt: STARTS_AT,
      },
    })

    await resetDatabase(prisma)

    expect(await prisma.booking.count()).toBe(0)
    expect(await prisma.event.count()).toBe(0)
    expect(await prisma.user.count()).toBe(0)

    const fresh = await prisma.user.create({
      data: { name: 'First', email: 'first@example.test', passwordHash: 'x' },
    })
    expect(fresh.id).toBe(1)
  })
})
