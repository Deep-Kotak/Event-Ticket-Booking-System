import { describe, expect, it } from 'vitest'
import { Booking } from '../../../src/domain/booking.js'
import {
  BookingAlreadyCancelled,
  EventAlreadyStarted,
  NotBookingOwner,
} from '../../../src/domain/errors.js'
import { FIXED_NOW, buildSavedBooking } from '../../support/builders.js'

describe('Booking.fromPersistence', () => {
  it('loads a booking with all stored fields', () => {
    const record = {
      id: 42,
      userId: 10,
      eventId: 3,
      tickets: 2,
      totalPricePaise: 99900,
      status: 'CONFIRMED' as const,
      bookedAt: FIXED_NOW,
    }

    const booking = Booking.fromPersistence(record)

    expect(booking.id).toBe(42)
    expect(booking.userId).toBe(10)
    expect(booking.eventId).toBe(3)
    expect(booking.tickets).toBe(2)
    expect(booking.totalPricePaise).toBe(99900)
    expect(booking.status).toBe('CONFIRMED')
    expect(booking.bookedAt).toBe(FIXED_NOW)
  })
})

describe('Booking.cancel', () => {
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
  const eventStartsAt = new Date(FIXED_NOW.getTime() + SEVEN_DAYS_MS)

  it('allows the owner to cancel a confirmed booking before the event starts', () => {
    const booking = buildSavedBooking()

    const cancelled = booking.cancel(10, eventStartsAt, FIXED_NOW)

    expect(cancelled.id).toBe(booking.id)
    expect(cancelled.userId).toBe(booking.userId)
    expect(cancelled.eventId).toBe(booking.eventId)
    expect(cancelled.tickets).toBe(booking.tickets)
    expect(cancelled.totalPricePaise).toBe(booking.totalPricePaise)
    expect(cancelled.bookedAt).toBe(booking.bookedAt)
    expect(cancelled.status).toBe('CANCELLED')
    expect(booking.status).toBe('CONFIRMED')
  })

  it('rejects a requester who is not the owner', () => {
    const booking = buildSavedBooking({ userId: 10 })

    expect(() => booking.cancel(99, eventStartsAt, FIXED_NOW)).toThrow(
      NotBookingOwner,
    )
  })

  it('rejects cancelling an already cancelled booking', () => {
    const booking = buildSavedBooking({ status: 'CANCELLED' })

    expect(() => booking.cancel(10, eventStartsAt, FIXED_NOW)).toThrow(
      BookingAlreadyCancelled,
    )
  })

  it.each([
    { label: 'at the event start', offsetMs: 0 },
    { label: 'after the event start', offsetMs: 1000 },
  ])('rejects cancelling $label', ({ offsetMs }) => {
    const booking = buildSavedBooking()
    const now = new Date(eventStartsAt.getTime() + offsetMs)

    expect(() => booking.cancel(10, eventStartsAt, now)).toThrow(
      EventAlreadyStarted,
    )
  })
})
