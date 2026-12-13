import type { BookingRepository } from '../../src/application/booking-repository.js'
import { Booking } from '../../src/domain/booking.js'
import { InsufficientSeats } from '../../src/domain/errors.js'
import type { InMemoryEventRepository } from './in-memory-event-repository.js'

export class InMemoryBookingRepository implements BookingRepository {
  private readonly eventIdsWithBookings = new Set<number>()
  private readonly bookings: Booking[] = []
  private nextId = 1

  constructor(private readonly eventRepository?: InMemoryEventRepository) {}

  addForEvent(eventId: number): void {
    this.eventIdsWithBookings.add(eventId)
  }

  async existsForEvent(eventId: number): Promise<boolean> {
    return (
      this.eventIdsWithBookings.has(eventId) ||
      this.bookings.some((booking) => booking.eventId === eventId)
    )
  }

  async createWithSeatReservation(booking: Booking): Promise<Booking> {
    if (!this.eventRepository) {
      throw new Error('InMemoryEventRepository is required for reservations')
    }
    const event = await this.eventRepository.findById(booking.eventId)
    if (!event || event.seatsAvailable < booking.tickets) {
      throw new InsufficientSeats('Not enough seats available')
    }
    await this.eventRepository.incrementSeats(booking.eventId, -booking.tickets)
    const saved = Booking.fromPersistence({
      id: this.nextId++,
      userId: booking.userId,
      eventId: booking.eventId,
      tickets: booking.tickets,
      totalPricePaise: booking.totalPricePaise,
      status: booking.status,
      bookedAt: booking.bookedAt,
    })
    this.bookings.push(saved)
    return saved
  }
}
