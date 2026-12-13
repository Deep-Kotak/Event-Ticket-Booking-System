import type { Booking } from '../domain/booking.js'

export type BookingWithEvent = {
  booking: Booking
  event: {
    id: number
    code: string
    name: string
    startsAt: Date
  }
}

export interface BookingRepository {
  existsForEvent(eventId: number): Promise<boolean>
  findById(id: number): Promise<Booking | null>
  findForUser(userId: number): Promise<BookingWithEvent[]>
  createWithSeatReservation(booking: Booking): Promise<Booking>
  cancelAndReleaseSeats(booking: Booking): Promise<Booking>
}
