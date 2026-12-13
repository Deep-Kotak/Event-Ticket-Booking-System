import type {
  BookingRepository,
  BookingWithEvent,
} from '../../src/application/booking-repository.js'
import { Booking } from '../../src/domain/booking.js'
import {
  BookingAlreadyCancelled,
  InsufficientSeats,
} from '../../src/domain/errors.js'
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

  async findById(id: number): Promise<Booking | null> {
    return this.bookings.find((booking) => booking.id === id) ?? null
  }

  async findForUser(userId: number): Promise<BookingWithEvent[]> {
    if (!this.eventRepository) {
      throw new Error('InMemoryEventRepository is required for findForUser')
    }
    const matching = this.bookings
      .filter((booking) => booking.userId === userId)
      .sort(
        (a, b) =>
          b.bookedAt.getTime() - a.bookedAt.getTime() || b.id! - a.id!,
      )
    const results: BookingWithEvent[] = []
    for (const booking of matching) {
      const event = await this.eventRepository.findById(booking.eventId)
      if (!event) continue
      results.push({
        booking,
        event: {
          id: event.id!,
          code: event.code,
          name: event.name,
          startsAt: event.startsAt,
        },
      })
    }
    return results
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

  async cancelAndReleaseSeats(booking: Booking): Promise<Booking> {
    if (!this.eventRepository) {
      throw new Error('InMemoryEventRepository is required for cancellation')
    }
    const index = this.bookings.findIndex((item) => item.id === booking.id)
    const stored = index === -1 ? null : this.bookings[index]
    if (!stored || stored.status !== 'CONFIRMED') {
      throw new BookingAlreadyCancelled(
        `Booking ${booking.id} is already cancelled`,
      )
    }
    this.bookings[index] = booking
    await this.eventRepository.incrementSeats(booking.eventId, booking.tickets)
    return booking
  }
}
