// Base class for every domain rule violation. Each subclass carries a stable
// UPPER_SNAKE_CASE code that the HTTP layer maps to a status; name is set to the
// concrete class name so logs and assertions read naturally.
export class DomainError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.code = code
    this.name = new.target.name
  }
}

export class InvalidEventDetails extends DomainError {
  constructor(message: string) {
    super('INVALID_EVENT_DETAILS', message)
  }
}

export class EventAlreadyStarted extends DomainError {
  constructor(message: string) {
    super('EVENT_ALREADY_STARTED', message)
  }
}

export class InvalidSeatCount extends DomainError {
  constructor(message: string) {
    super('INVALID_SEAT_COUNT', message)
  }
}

export class InvalidTicketCount extends DomainError {
  constructor(message: string) {
    super('INVALID_TICKET_COUNT', message)
  }
}

export class InsufficientSeats extends DomainError {
  constructor(message: string) {
    super('INSUFFICIENT_SEATS', message)
  }
}

export class NotBookingOwner extends DomainError {
  constructor(message: string) {
    super('NOT_BOOKING_OWNER', message)
  }
}

export class BookingAlreadyCancelled extends DomainError {
  constructor(message: string) {
    super('BOOKING_ALREADY_CANCELLED', message)
  }
}

export class DuplicateEventCode extends DomainError {
  constructor(code: string) {
    super('DUPLICATE_EVENT_CODE', `Event code ${code} already exists`)
  }
}
