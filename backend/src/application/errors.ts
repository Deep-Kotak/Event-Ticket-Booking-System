import { DomainError } from '../domain/errors.js'

export class EmailAlreadyRegistered extends DomainError {
  constructor(email: string) {
    super('EMAIL_ALREADY_REGISTERED', `Email ${email} is already registered`)
  }
}

export class InvalidCredentials extends DomainError {
  constructor() {
    super('INVALID_CREDENTIALS', 'Invalid email or password')
  }
}

export class EventNotFound extends DomainError {
  constructor(id: number) {
    super('EVENT_NOT_FOUND', `Event ${id} was not found`)
  }
}

export class BookingNotFound extends DomainError {
  constructor(id: number) {
    super('BOOKING_NOT_FOUND', `Booking ${id} was not found`)
  }
}

export class EventHasBookings extends DomainError {
  constructor(id: number) {
    super(
      'EVENT_HAS_BOOKINGS',
      `Event ${id} cannot be deleted because it has bookings`,
    )
  }
}

export class AuthenticationRequired extends DomainError {
  constructor() {
    super('AUTHENTICATION_REQUIRED', 'Please log in to continue')
  }
}

export class AdminRequired extends DomainError {
  constructor() {
    super('ADMIN_REQUIRED', 'Admin access required')
  }
}
