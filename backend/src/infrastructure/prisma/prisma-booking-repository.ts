import type { PrismaClient } from '../../../generated/prisma/client.js'
import type { BookingRepository } from '../../application/booking-repository.js'

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existsForEvent(eventId: number): Promise<boolean> {
    const row = await this.prisma.booking.findFirst({
      where: { eventId },
      select: { id: true },
    })
    return row !== null
  }
}
