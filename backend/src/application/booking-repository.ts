import type { Booking } from '../domain/booking.js'

export interface BookingRepository {
  existsForEvent(eventId: number): Promise<boolean>
  createWithSeatReservation(booking: Booking): Promise<Booking>
}
