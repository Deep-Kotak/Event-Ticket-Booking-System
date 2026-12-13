import type { PrismaClient } from '../../../generated/prisma/client.js'
import type {
  BookingRepository,
  BookingWithEvent,
} from '../../application/booking-repository.js'
import type { Booking } from '../../domain/booking.js'
import { InsufficientSeats } from '../../domain/errors.js'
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

  async findById(): Promise<Booking | null> {
    throw new Error('Not implemented')
  }

  async findForUser(): Promise<BookingWithEvent[]> {
    throw new Error('Not implemented')
  }

  async cancelAndReleaseSeats(): Promise<Booking> {
    throw new Error('Not implemented')
  }
}
