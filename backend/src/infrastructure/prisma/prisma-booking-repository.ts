import type { PrismaClient } from '../../../generated/prisma/client.js'
import type { BookingRepository } from '../../application/booking-repository.js'
import type { Booking } from '../../domain/booking.js'

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existsForEvent(eventId: number): Promise<boolean> {
    const row = await this.prisma.booking.findFirst({
      where: { eventId },
      select: { id: true },
    })
    return row !== null
  }

  async createWithSeatReservation(): Promise<Booking> {
    throw new Error('Not implemented')
  }
}
