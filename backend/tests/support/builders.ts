import { Booking, type BookingStatus } from '../../src/domain/booking.js'
import { Event, type EventDetails } from '../../src/domain/event.js'

export const FIXED_NOW = new Date('2027-01-01T00:00:00.000Z')

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

export function buildEventDetails(
  overrides: Partial<EventDetails> = {},
): EventDetails {
  return {
    code: 'CONC-2027-01',
    name: 'New Year Concert',
    venue: 'City Arena',
    category: 'CONCERT',
    startsAt: new Date(FIXED_NOW.getTime() + SEVEN_DAYS_MS),
    ticketPricePaise: 49950,
    seatsAvailable: 100,
    ...overrides,
  }
}

export function buildSavedEvent(
  overrides: Partial<EventDetails> & { id?: number } = {},
): Event {
  const { id = 1, ...detailsOverrides } = overrides
  return Event.fromPersistence({ ...buildEventDetails(detailsOverrides), id })
}

export type SavedBookingFields = {
  id: number
  userId: number
  eventId: number
  tickets: number
  totalPricePaise: number
  status: BookingStatus
  bookedAt: Date
}

export function buildSavedBooking(
  overrides: Partial<SavedBookingFields> = {},
): Booking {
  return Booking.fromPersistence({
    id: 1,
    userId: 10,
    eventId: 1,
    tickets: 2,
    totalPricePaise: 99900,
    status: 'CONFIRMED',
    bookedAt: FIXED_NOW,
    ...overrides,
  })
}
