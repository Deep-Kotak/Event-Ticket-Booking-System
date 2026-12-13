import { describe, expect, it } from 'vitest'
import {
  BookingNotFound,
  EventNotFound,
} from '../../../src/application/errors.js'
import { BookingService } from '../../../src/application/services/booking-service.js'
import { Event } from '../../../src/domain/event.js'
import { FIXED_NOW, buildEventDetails } from '../../support/builders.js'
import { FixedClock } from '../../support/fixed-clock.js'
import { InMemoryBookingRepository } from '../../support/in-memory-booking-repository.js'
import { InMemoryEventRepository } from '../../support/in-memory-event-repository.js'

function createBookingService() {
  const eventRepository = new InMemoryEventRepository()
  const bookingRepository = new InMemoryBookingRepository(eventRepository)
  const clock = new FixedClock(FIXED_NOW)
  const bookingService = new BookingService(
    eventRepository,
    bookingRepository,
    clock,
  )
  return { bookingService, eventRepository, bookingRepository }
}

describe('BookingService.bookTickets', () => {
  it('saves a confirmed booking with an id and reduces the event seats', async () => {
    const { bookingService, eventRepository } = createBookingService()
    const event = await eventRepository.create(
      Event.create(
        buildEventDetails({ seatsAvailable: 10, ticketPricePaise: 49950 }),
        FIXED_NOW,
      ),
    )

    const booking = await bookingService.bookTickets(7, event.id!, 3)

    expect(booking.id).toBe(1)
    expect(booking.userId).toBe(7)
    expect(booking.eventId).toBe(event.id)
    expect(booking.tickets).toBe(3)
    expect(booking.totalPricePaise).toBe(149850)
    expect(booking.status).toBe('CONFIRMED')
    expect(booking.bookedAt).toBe(FIXED_NOW)
    const updatedEvent = await eventRepository.findById(event.id!)
    expect(updatedEvent?.seatsAvailable).toBe(7)
  })

  it('rejects an unknown event', async () => {
    const { bookingService } = createBookingService()

    await expect(bookingService.bookTickets(7, 999, 1)).rejects.toThrow(
      EventNotFound,
    )
  })
})

describe('BookingService.listMyBookings', () => {
  it('returns only the user bookings with event summaries', async () => {
    const { bookingService, eventRepository } = createBookingService()
    const event = await eventRepository.create(
      Event.create(
        buildEventDetails({ code: 'CONC-1', name: 'New Year Concert' }),
        FIXED_NOW,
      ),
    )
    const userBooking = await bookingService.bookTickets(7, event.id!, 2)
    await bookingService.bookTickets(8, event.id!, 1)

    const results = await bookingService.listMyBookings(7)

    expect(results).toEqual([
      {
        booking: userBooking,
        event: {
          id: event.id,
          code: 'CONC-1',
          name: 'New Year Concert',
          startsAt: event.startsAt,
        },
      },
    ])
  })
})

describe('BookingService.cancelBooking', () => {
  it('rejects an unknown booking', async () => {
    const { bookingService } = createBookingService()

    await expect(bookingService.cancelBooking(7, 999)).rejects.toThrow(
      BookingNotFound,
    )
  })

  it('returns the cancelled booking and restores the event seats', async () => {
    const { bookingService, eventRepository } = createBookingService()
    const event = await eventRepository.create(
      Event.create(buildEventDetails({ seatsAvailable: 10 }), FIXED_NOW),
    )
    const booking = await bookingService.bookTickets(7, event.id!, 4)

    const cancelled = await bookingService.cancelBooking(7, booking.id!)

    expect(cancelled.status).toBe('CANCELLED')
    const updatedEvent = await eventRepository.findById(event.id!)
    expect(updatedEvent?.seatsAvailable).toBe(10)
  })
})
