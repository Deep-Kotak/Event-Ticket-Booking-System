import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { EventHasBookings } from '../../../src/application/errors.js'
import { Event } from '../../../src/domain/event.js'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import { PrismaEventRepository } from '../../../src/infrastructure/prisma/prisma-event-repository.js'
import { FIXED_NOW, buildEventDetails } from '../../support/builders.js'
import { runEventRepositoryContract } from '../../support/contracts/event-repository-contract.js'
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

runEventRepositoryContract(() => new PrismaEventRepository(prisma))

describe('PrismaEventRepository specifics', () => {
  const repository = new PrismaEventRepository(prisma)

  it('throws EventHasBookings when deleting an event that has a booking', async () => {
    const user = await insertUser(prisma)
    const event = await insertEvent(prisma)
    await insertBooking(prisma, { userId: user.id, eventId: event.id })

    await expect(repository.delete(event.id)).rejects.toThrow(EventHasBookings)
  })

  it.each([{ paise: 49950 }, { paise: 1 }])(
    'round-trips ticket price of $paise paise exactly',
    async ({ paise }) => {
      const saved = await repository.create(
        Event.create(
          buildEventDetails({ ticketPricePaise: paise }),
          FIXED_NOW,
        ),
      )

      const loaded = await repository.findById(saved.id!)

      expect(loaded?.ticketPricePaise).toBe(paise)
    },
  )

  it('round-trips startsAt as the same UTC instant', async () => {
    const startsAt = new Date('2027-06-15T14:30:45.123Z')
    const saved = await repository.create(
      Event.create(buildEventDetails({ startsAt }), FIXED_NOW),
    )

    const loaded = await repository.findById(saved.id!)

    expect(loaded?.startsAt.toISOString()).toBe('2027-06-15T14:30:45.123Z')
  })
})
