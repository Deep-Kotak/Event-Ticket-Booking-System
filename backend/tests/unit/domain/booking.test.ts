import { describe, expect, it } from 'vitest'
import { Booking } from '../../../src/domain/booking.js'
import { FIXED_NOW } from '../../support/builders.js'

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
