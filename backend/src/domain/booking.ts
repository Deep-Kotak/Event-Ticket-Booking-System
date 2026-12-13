export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export class Booking {
  private constructor(
    readonly id: number | null,
    readonly userId: number,
    readonly eventId: number,
    readonly tickets: number,
    readonly totalPricePaise: number,
    readonly status: BookingStatus,
    readonly bookedAt: Date,
  ) {}

  // Only Event.createBooking should call this, so booking rules always run first.
  static create(params: {
    userId: number
    eventId: number
    tickets: number
    ticketPricePaise: number
    bookedAt: Date
  }): Booking {
    return new Booking(
      null,
      params.userId,
      params.eventId,
      params.tickets,
      params.ticketPricePaise * params.tickets,
      'CONFIRMED',
      params.bookedAt,
    )
  }
}
