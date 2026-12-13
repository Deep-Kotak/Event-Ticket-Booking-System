import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaBookingRepository } from '../../../src/infrastructure/prisma/prisma-booking-repository.js'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import { runBookingRepositoryContract } from '../../support/contracts/booking-repository-contract.js'
import {
  insertBooking,
  insertEvent,
  insertUser,
} from '../../support/db-builders.js'
import { resetDatabase } from '../../support/reset-database.js'

const prisma = createPrismaClient(process.env.DATABASE_URL!)

beforeEach(async () => {
  await resetDatabase(prisma)
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('PrismaBookingRepository.existsForEvent', () => {
  const repository = new PrismaBookingRepository(prisma)

  it('returns true with a booking and false without', async () => {
    const user = await insertUser(prisma)
    const eventWithBooking = await insertEvent(prisma)
    const eventWithoutBooking = await insertEvent(prisma)
    await insertBooking(prisma, {
      userId: user.id,
      eventId: eventWithBooking.id,
    })

    await expect(repository.existsForEvent(eventWithBooking.id)).resolves.toBe(
      true,
    )
    await expect(
      repository.existsForEvent(eventWithoutBooking.id),
    ).resolves.toBe(false)
  })
})

runBookingRepositoryContract(() => ({
  bookingRepository: new PrismaBookingRepository(prisma),
  insertUser: async () => (await insertUser(prisma)).id,
  insertEvent: async (overrides) => (await insertEvent(prisma, overrides)).id,
  seatsOf: async (eventId) => {
    const row = await prisma.event.findUniqueOrThrow({ where: { id: eventId } })
    return row.seatsAvailable
  },
}))
