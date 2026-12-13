import type { PrismaClient } from '../../../generated/prisma/client.js'
import type {
  BookingRepository,
  BookingWithEvent,
} from '../../application/booking-repository.js'
import type { Booking } from '../../domain/booking.js'
import {
  BookingAlreadyCancelled,
  InsufficientSeats,
} from '../../domain/errors.js'
import { toBooking, toBookingData } from './mappers.js'

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existsForEvent(eventId: number): Promise<boolean> {
    const row = await this.prisma.booking.findFirst({
      where: { eventId },
      select: { id: true },
    })
    return row !== null
  }

  async findById(id: number): Promise<Booking | null> {
    const row = await this.prisma.booking.findUnique({ where: { id } })
    return row ? toBooking(row) : null
  }

  async findForUser(userId: number): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: {
        event: {
          select: { id: true, code: true, name: true, startsAt: true },
        },
      },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
    })
    return rows.map((row) => ({
      booking: toBooking(row),
      event: row.event,
    }))
  }

  async createWithSeatReservation(booking: Booking): Promise<Booking> {
    return this.prisma.$transaction(async (tx) => {
      // Conditional update ensures two concurrent requests cannot both pass
      // the seatsAvailable check and oversell the event.
      const updated = await tx.event.updateMany({
        where: {
          id: booking.eventId,
          seatsAvailable: { gte: booking.tickets },
        },
        data: {
          seatsAvailable: { decrement: booking.tickets },
        },
      })
      if (updated.count === 0) {
        throw new InsufficientSeats('Not enough seats available')
      }
      const row = await tx.booking.create({ data: toBookingData(booking) })
      return toBooking(row)
    })
  }

  async cancelAndReleaseSeats(booking: Booking): Promise<Booking> {
    return this.prisma.$transaction(async (tx) => {
      // Conditional status update ensures two concurrent cancellations cannot
      // both pass and restore the event's seats twice.
      const updated = await tx.booking.updateMany({
        where: { id: booking.id!, status: 'CONFIRMED' },
        data: { status: 'CANCELLED' },
      })
      if (updated.count === 0) {
        throw new BookingAlreadyCancelled(
          `Booking ${booking.id} is already cancelled`,
        )
      }
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      })
      return booking
    })
  }
}
