import { BookingAlreadyCancelled, NotBookingOwner } from './errors.js'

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

  static fromPersistence(record: {
    id: number
    userId: number
    eventId: number
    tickets: number
    totalPricePaise: number
    status: BookingStatus
    bookedAt: Date
  }): Booking {
    return new Booking(
      record.id,
      record.userId,
      record.eventId,
      record.tickets,
      record.totalPricePaise,
      record.status,
      record.bookedAt,
    )
  }

  cancel(
    requestingUserId: number,
    _eventStartsAt: Date,
    _now: Date,
  ): Booking {
    if (requestingUserId !== this.userId) {
      throw new NotBookingOwner(
        `User ${requestingUserId} cannot cancel booking ${this.id} owned by user ${this.userId}`,
      )
    }
    if (this.status === 'CANCELLED') {
      throw new BookingAlreadyCancelled(
        `Booking ${this.id} is already cancelled`,
      )
    }
    return new Booking(
      this.id,
      this.userId,
      this.eventId,
      this.tickets,
      this.totalPricePaise,
      'CANCELLED',
      this.bookedAt,
    )
  }
}
