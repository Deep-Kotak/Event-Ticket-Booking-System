import { Booking } from './booking.js'
import {
  EventAlreadyStarted,
  InsufficientSeats,
  InvalidEventDetails,
  InvalidSeatCount,
  InvalidTicketCount,
} from './errors.js'

export type Category = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE'

const CATEGORIES: readonly Category[] = [
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
]

export type EventDetails = {
  code: string
  name: string
  venue: string
  category: Category
  startsAt: Date
  ticketPricePaise: number
  seatsAvailable: number
}

export class Event {
  private constructor(
    readonly id: number | null,
    readonly code: string,
    readonly name: string,
    readonly venue: string,
    readonly category: Category,
    readonly startsAt: Date,
    readonly ticketPricePaise: number,
    readonly seatsAvailable: number,
  ) {}

  static create(details: EventDetails, now: Date): Event {
    const valid = Event.validate(details, now)
    return new Event(
      null,
      valid.code,
      valid.name,
      valid.venue,
      valid.category,
      valid.startsAt,
      valid.ticketPricePaise,
      valid.seatsAvailable,
    )
  }

  static fromPersistence(record: EventDetails & { id: number }): Event {
    return new Event(
      record.id,
      record.code,
      record.name,
      record.venue,
      record.category,
      record.startsAt,
      record.ticketPricePaise,
      record.seatsAvailable,
    )
  }

  hasStarted(now: Date): boolean {
    return this.startsAt.getTime() <= now.getTime()
  }

  update(details: EventDetails, now: Date): Event {
    if (this.hasStarted(now)) {
      throw new EventAlreadyStarted(
        'Cannot update an event that has already started',
      )
    }
    const valid = Event.validate(details, now)
    return new Event(
      this.id,
      valid.code,
      valid.name,
      valid.venue,
      valid.category,
      valid.startsAt,
      valid.ticketPricePaise,
      valid.seatsAvailable,
    )
  }

  addSeats(seats: number, now: Date): Event {
    if (this.hasStarted(now)) {
      throw new EventAlreadyStarted(
        'Cannot add seats to an event that has already started',
      )
    }
    if (!Number.isInteger(seats) || seats <= 0) {
      throw new InvalidSeatCount(
        'Seats to add must be a whole number greater than zero',
      )
    }
    return new Event(
      this.id,
      this.code,
      this.name,
      this.venue,
      this.category,
      this.startsAt,
      this.ticketPricePaise,
      this.seatsAvailable + seats,
    )
  }

  createBooking(userId: number, tickets: number, now: Date): Booking {
    const eventId = this.assertCanBook(tickets, now)
    return Booking.create({
      userId,
      eventId,
      tickets,
      ticketPricePaise: this.ticketPricePaise,
      bookedAt: now,
    })
  }

  private assertCanBook(tickets: number, now: Date): number {
    if (this.id === null) {
      throw new Error('Cannot book an event that has not been saved')
    }
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new InvalidTicketCount(
        'Ticket count must be a whole number of at least 1',
      )
    }
    if (tickets > this.seatsAvailable) {
      throw new InsufficientSeats(
        `Only ${this.seatsAvailable} seats left for event ${this.code}`,
      )
    }
    if (this.hasStarted(now)) {
      throw new EventAlreadyStarted(
        'Cannot book an event that has already started',
      )
    }
    return this.id
  }

  // Validates and normalizes event details, returning a copy with the code
  // uppercased and the text fields trimmed. Shared by create and update.
  private static validate(details: EventDetails, now: Date): EventDetails {
    const code = details.code.trim().toUpperCase()
    const name = details.name.trim()
    const venue = details.venue.trim()
    if (!code || !name || !venue) {
      throw new InvalidEventDetails(
        'Event code, name and venue must not be blank',
      )
    }
    if (!CATEGORIES.includes(details.category)) {
      throw new InvalidEventDetails('Event category is not recognised')
    }
    if (
      !Number.isInteger(details.ticketPricePaise) ||
      details.ticketPricePaise < 0
    ) {
      throw new InvalidEventDetails(
        'Ticket price must be a whole number of paise that is zero or more',
      )
    }
    if (
      !Number.isInteger(details.seatsAvailable) ||
      details.seatsAvailable < 0
    ) {
      throw new InvalidEventDetails(
        'Seats available must be a whole number that is zero or more',
      )
    }
    if (details.startsAt.getTime() <= now.getTime()) {
      throw new InvalidEventDetails('Event start time must be in the future')
    }
    return { ...details, code, name, venue }
  }
}
