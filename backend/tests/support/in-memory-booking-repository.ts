import type { BookingRepository } from '../../src/application/booking-repository.js'

export class InMemoryBookingRepository implements BookingRepository {
  private readonly eventIdsWithBookings = new Set<number>()

  addForEvent(eventId: number): void {
    this.eventIdsWithBookings.add(eventId)
  }

  async existsForEvent(eventId: number): Promise<boolean> {
    return this.eventIdsWithBookings.has(eventId)
  }
}
