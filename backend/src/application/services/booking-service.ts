import type { Booking } from '../../domain/booking.js'
import type {
  BookingRepository,
  BookingWithEvent,
} from '../booking-repository.js'
import type { Clock } from '../clock.js'
import { BookingNotFound, EventNotFound } from '../errors.js'
import type { EventRepository } from '../event-repository.js'

export class BookingService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly bookingRepository: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async bookTickets(
    userId: number,
    eventId: number,
    tickets: number,
  ): Promise<Booking> {
    const event = await this.eventRepository.findById(eventId)
    if (!event) {
      throw new EventNotFound(eventId)
    }
    const booking = event.createBooking(userId, tickets, this.clock.now())
    return this.bookingRepository.createWithSeatReservation(booking)
  }

  async listMyBookings(userId: number): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findForUser(userId)
  }

  async cancelBooking(userId: number, bookingId: number): Promise<Booking> {
    const booking = await this.bookingRepository.findById(bookingId)
    if (!booking) {
      throw new BookingNotFound(bookingId)
    }
    const event = await this.eventRepository.findById(booking.eventId)
    if (!event) {
      throw new EventNotFound(booking.eventId)
    }
    const cancelled = booking.cancel(userId, event.startsAt, this.clock.now())
    return this.bookingRepository.cancelAndReleaseSeats(cancelled)
  }
}
