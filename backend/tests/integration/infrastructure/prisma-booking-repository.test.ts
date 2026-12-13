import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { Booking } from '../../../src/domain/booking.js'
import {
  BookingAlreadyCancelled,
  InsufficientSeats,
} from '../../../src/domain/errors.js'
import { PrismaBookingRepository } from '../../../src/infrastructure/prisma/prisma-booking-repository.js'
import { createPrismaClient } from '../../../src/infrastructure/prisma/prisma-client.js'
import { FIXED_NOW } from '../../support/builders.js'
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

describe('PrismaBookingRepository specifics', () => {
  const repository = new PrismaBookingRepository(prisma)

  it('allows only one of two simultaneous reservations for the last seat', async () => {
    const user1 = await insertUser(prisma)
    const user2 = await insertUser(prisma)
    const event = await insertEvent(prisma, {
      seatsAvailable: 1,
      ticketPricePaise: 49950,
    })
    const b1 = Booking.create({
      userId: user1.id,
      eventId: event.id,
      tickets: 1,
      ticketPricePaise: 49950,
      bookedAt: FIXED_NOW,
    })
    const b2 = Booking.create({
      userId: user2.id,
      eventId: event.id,
      tickets: 1,
      ticketPricePaise: 49950,
      bookedAt: FIXED_NOW,
    })

    const results = await Promise.allSettled([
      repository.createWithSeatReservation(b1),
      repository.createWithSeatReservation(b2),
    ])

    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    )
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toBeInstanceOf(InsufficientSeats)
    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    })
    expect(updatedEvent.seatsAvailable).toBe(0)
  })

  it('round-trips totalPricePaise exactly', async () => {
    const user = await insertUser(prisma)
    const event = await insertEvent(prisma, {
      seatsAvailable: 10,
      ticketPricePaise: 49950,
    })
    const booking = Booking.create({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      ticketPricePaise: 49950,
      bookedAt: FIXED_NOW,
    })

    const saved = await repository.createWithSeatReservation(booking)

    expect(saved.totalPricePaise).toBe(149850)
  })

  it('restores seats only once for two simultaneous cancellations', async () => {
    const user = await insertUser(prisma)
    const event = await insertEvent(prisma, {
      seatsAvailable: 10,
      ticketPricePaise: 49950,
    })
    const saved = await repository.createWithSeatReservation(
      Booking.create({
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        ticketPricePaise: 49950,
        bookedAt: FIXED_NOW,
      }),
    )
    const cancelled = saved.cancel(user.id, event.startsAt, FIXED_NOW)

    const results = await Promise.allSettled([
      repository.cancelAndReleaseSeats(cancelled),
      repository.cancelAndReleaseSeats(cancelled),
    ])

    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    )
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toBeInstanceOf(BookingAlreadyCancelled)
    const updatedEvent = await prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    })
    expect(updatedEvent.seatsAvailable).toBe(10)
  })
})
