import { describe, expect, it } from 'vitest'
import { Event, type Category } from '../../../src/domain/event.js'
import {
  EventAlreadyStarted,
  InsufficientSeats,
  InvalidEventDetails,
  InvalidSeatCount,
  InvalidTicketCount,
} from '../../../src/domain/errors.js'
import {
  FIXED_NOW,
  buildEventDetails,
  buildSavedEvent,
} from '../../support/builders.js'

describe('Event.create', () => {
  it('creates an event from valid details', () => {
    const details = buildEventDetails()

    const event = Event.create(details, FIXED_NOW)

    expect(event.id).toBeNull()
    expect(event.code).toBe(details.code)
    expect(event.name).toBe(details.name)
    expect(event.venue).toBe(details.venue)
    expect(event.category).toBe(details.category)
    expect(event.startsAt).toBe(details.startsAt)
    expect(event.ticketPricePaise).toBe(details.ticketPricePaise)
    expect(event.seatsAvailable).toBe(details.seatsAvailable)
  })

  it('trims and uppercases the event code', () => {
    const details = buildEventDetails({ code: '  conc-2027-01  ' })

    const event = Event.create(details, FIXED_NOW)

    expect(event.code).toBe('CONC-2027-01')
  })

  it.each([
    ['code', { code: '   ' }],
    ['name', { name: '' }],
    ['venue', { venue: '   ' }],
  ])('rejects a blank %s', (_field, override) => {
    const details = buildEventDetails(override)

    expect(() => Event.create(details, FIXED_NOW)).toThrow(InvalidEventDetails)
  })

  it('rejects an unknown category', () => {
    const details = buildEventDetails({ category: 'FESTIVAL' as Category })

    expect(() => Event.create(details, FIXED_NOW)).toThrow(InvalidEventDetails)
  })

  it.each([{ ticketPricePaise: -1 }, { ticketPricePaise: 10.5 }])(
    'rejects a ticket price of $ticketPricePaise paise',
    ({ ticketPricePaise }) => {
      const details = buildEventDetails({ ticketPricePaise })

      expect(() => Event.create(details, FIXED_NOW)).toThrow(InvalidEventDetails)
    },
  )

  it.each([{ seatsAvailable: -1 }, { seatsAvailable: 2.5 }])(
    'rejects $seatsAvailable seats available',
    ({ seatsAvailable }) => {
      const details = buildEventDetails({ seatsAvailable })

      expect(() => Event.create(details, FIXED_NOW)).toThrow(InvalidEventDetails)
    },
  )

  it.each([
    { label: 'equal to now', startsAt: FIXED_NOW },
    { label: 'in the past', startsAt: new Date(FIXED_NOW.getTime() - 1000) },
  ])('rejects a start time $label', ({ startsAt }) => {
    const details = buildEventDetails({ startsAt })

    expect(() => Event.create(details, FIXED_NOW)).toThrow(InvalidEventDetails)
  })
})

describe('Event.hasStarted', () => {
  const event = Event.create(buildEventDetails(), FIXED_NOW)

  it.each([
    { label: 'before the start time', offsetMs: -1, expected: false },
    { label: 'at the start time', offsetMs: 0, expected: true },
    { label: 'after the start time', offsetMs: 1, expected: true },
  ])('is $expected $label', ({ offsetMs, expected }) => {
    const now = new Date(event.startsAt.getTime() + offsetMs)

    expect(event.hasStarted(now)).toBe(expected)
  })
})

describe('Event.fromPersistence', () => {
  it('loads a past event without the date check and keeps the id', () => {
    const details = buildEventDetails({
      startsAt: new Date(FIXED_NOW.getTime() - 1000),
    })

    const event = Event.fromPersistence({ ...details, id: 42 })

    expect(event.id).toBe(42)
    expect(event.startsAt).toBe(details.startsAt)
  })
})

describe('Event.update', () => {
  it('replaces the details of an upcoming event and keeps the id', () => {
    const event = Event.fromPersistence({ ...buildEventDetails(), id: 7 })
    const newDetails = buildEventDetails({ name: 'Renamed', seatsAvailable: 250 })

    const updated = event.update(newDetails, FIXED_NOW)

    expect(updated.id).toBe(7)
    expect(updated.name).toBe('Renamed')
    expect(updated.seatsAvailable).toBe(250)
  })

  it('rejects an update that moves the start time to the past', () => {
    const event = Event.fromPersistence({ ...buildEventDetails(), id: 7 })
    const pastDetails = buildEventDetails({
      startsAt: new Date(FIXED_NOW.getTime() - 1000),
    })

    expect(() => event.update(pastDetails, FIXED_NOW)).toThrow(
      InvalidEventDetails,
    )
  })

  it('rejects an update to an event that has already started', () => {
    const event = Event.fromPersistence({ ...buildEventDetails(), id: 7 })
    const afterStart = new Date(event.startsAt.getTime() + 1000)
    const laterDetails = buildEventDetails({
      startsAt: new Date(afterStart.getTime() + 1000),
    })

    expect(() => event.update(laterDetails, afterStart)).toThrow(
      EventAlreadyStarted,
    )
  })
})

describe('Event.addSeats', () => {
  it('increases seats of an upcoming event and leaves the original unchanged', () => {
    const event = Event.fromPersistence({
      ...buildEventDetails({ seatsAvailable: 100 }),
      id: 3,
    })

    const updated = event.addSeats(50, FIXED_NOW)

    expect(updated.seatsAvailable).toBe(150)
    expect(event.seatsAvailable).toBe(100)
  })

  it.each([{ seats: 0 }, { seats: -5 }, { seats: 1.5 }])(
    'rejects adding $seats seats',
    ({ seats }) => {
      const event = Event.fromPersistence({ ...buildEventDetails(), id: 3 })

      expect(() => event.addSeats(seats, FIXED_NOW)).toThrow(InvalidSeatCount)
    },
  )

  it('rejects adding seats to an event that has already started', () => {
    const event = Event.fromPersistence({ ...buildEventDetails(), id: 3 })
    const afterStart = new Date(event.startsAt.getTime() + 1000)

    expect(() => event.addSeats(10, afterStart)).toThrow(EventAlreadyStarted)
  })
})

describe('Event.createBooking', () => {
  it('creates a CONFIRMED booking with the user, event id, tickets and bookedAt = now', () => {
    const event = buildSavedEvent({ id: 12 })

    const booking = event.createBooking(7, 2, FIXED_NOW)

    expect(booking.id).toBeNull()
    expect(booking.userId).toBe(7)
    expect(booking.eventId).toBe(12)
    expect(booking.tickets).toBe(2)
    expect(booking.status).toBe('CONFIRMED')
    expect(booking.bookedAt).toBe(FIXED_NOW)
  })

  it('sets totalPricePaise to ticket price x tickets', () => {
    const event = buildSavedEvent({ ticketPricePaise: 49950 })

    const booking = event.createBooking(7, 3, FIXED_NOW)

    expect(booking.totalPricePaise).toBe(149850)
  })

  it('accepts tickets exactly equal to seats available', () => {
    const event = buildSavedEvent({ seatsAvailable: 5 })

    const booking = event.createBooking(7, 5, FIXED_NOW)

    expect(booking.tickets).toBe(5)
  })

  it.each([{ tickets: 0 }, { tickets: -1 }, { tickets: 2.5 }])(
    'rejects $tickets tickets',
    ({ tickets }) => {
      const event = buildSavedEvent()

      expect(() => event.createBooking(7, tickets, FIXED_NOW)).toThrow(
        InvalidTicketCount,
      )
    },
  )

  it('rejects more tickets than seats available', () => {
    const event = buildSavedEvent({ seatsAvailable: 3 })

    expect(() => event.createBooking(7, 4, FIXED_NOW)).toThrow(
      InsufficientSeats,
    )
  })

  it('rejects booking a sold-out event', () => {
    const event = buildSavedEvent({ seatsAvailable: 0 })

    expect(() => event.createBooking(7, 1, FIXED_NOW)).toThrow(
      InsufficientSeats,
    )
  })

  it.each([
    { label: 'at the start time', offsetMs: 0 },
    { label: 'after the start time', offsetMs: 1000 },
  ])('rejects booking $label', ({ offsetMs }) => {
    const event = buildSavedEvent()
    const now = new Date(event.startsAt.getTime() + offsetMs)

    expect(() => event.createBooking(7, 1, now)).toThrow(EventAlreadyStarted)
  })

  it('does not change the event seatsAvailable', () => {
    const event = buildSavedEvent({ seatsAvailable: 10 })

    event.createBooking(7, 4, FIXED_NOW)

    expect(event.seatsAvailable).toBe(10)
  })

  it('refuses an event that has never been saved', () => {
    const event = Event.create(buildEventDetails(), FIXED_NOW)

    expect(() => event.createBooking(7, 1, FIXED_NOW)).toThrow(
      'Cannot book an event that has not been saved',
    )
  })
})
