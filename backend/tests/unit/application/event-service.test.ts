import { describe, expect, it } from 'vitest'
import {
  EventHasBookings,
  EventNotFound,
} from '../../../src/application/errors.js'
import { EventService } from '../../../src/application/services/event-service.js'
import { DuplicateEventCode } from '../../../src/domain/errors.js'
import { Event } from '../../../src/domain/event.js'
import { FIXED_NOW, buildEventDetails } from '../../support/builders.js'
import { FixedClock } from '../../support/fixed-clock.js'
import { InMemoryBookingRepository } from '../../support/in-memory-booking-repository.js'
import { InMemoryEventRepository } from '../../support/in-memory-event-repository.js'

function createEventService() {
  const eventRepository = new InMemoryEventRepository()
  const bookingRepository = new InMemoryBookingRepository()
  const clock = new FixedClock(FIXED_NOW)
  const eventService = new EventService(
    eventRepository,
    bookingRepository,
    clock,
  )
  return { eventService, eventRepository, bookingRepository }
}

describe('EventService.createEvent', () => {
  it('saves and returns the event with an id', async () => {
    const { eventService } = createEventService()
    const details = buildEventDetails()

    const created = await eventService.createEvent(details)

    expect(created.id).toBe(1)
    expect(created.code).toBe(details.code)
    expect(created.name).toBe(details.name)
    expect(created.venue).toBe(details.venue)
    expect(created.category).toBe(details.category)
    expect(created.startsAt).toBe(details.startsAt)
    expect(created.ticketPricePaise).toBe(details.ticketPricePaise)
    expect(created.seatsAvailable).toBe(details.seatsAvailable)
  })

  it('rejects a code that is already used', async () => {
    const { eventService } = createEventService()
    await eventService.createEvent(buildEventDetails({ code: 'CONC-2027-01' }))

    await expect(
      eventService.createEvent(buildEventDetails({ code: 'conc-2027-01' })),
    ).rejects.toThrow(DuplicateEventCode)
  })
})

describe('EventService.updateEvent', () => {
  it('rejects an unknown event', async () => {
    const { eventService } = createEventService()

    await expect(
      eventService.updateEvent(999, buildEventDetails()),
    ).rejects.toThrow(EventNotFound)
  })

  it('rejects a code used by another event', async () => {
    const { eventService } = createEventService()
    await eventService.createEvent(buildEventDetails({ code: 'CONC-2027-01' }))
    const second = await eventService.createEvent(
      buildEventDetails({ code: 'CONC-2027-02' }),
    )

    await expect(
      eventService.updateEvent(
        second.id!,
        buildEventDetails({ code: 'CONC-2027-01' }),
      ),
    ).rejects.toThrow(DuplicateEventCode)
  })

  it('allows keeping the event own code', async () => {
    const { eventService } = createEventService()
    const created = await eventService.createEvent(
      buildEventDetails({ code: 'CONC-2027-01', name: 'Original' }),
    )

    const updated = await eventService.updateEvent(
      created.id!,
      buildEventDetails({ code: 'CONC-2027-01', name: 'Renamed' }),
    )

    expect(updated.name).toBe('Renamed')
  })
})

describe('EventService.deleteEvent', () => {
  it('rejects an event that has bookings', async () => {
    const { eventService, bookingRepository } = createEventService()
    const created = await eventService.createEvent(buildEventDetails())
    bookingRepository.addForEvent(created.id!)

    await expect(eventService.deleteEvent(created.id!)).rejects.toThrow(
      EventHasBookings,
    )
  })

  it('rejects an unknown event', async () => {
    const { eventService } = createEventService()

    await expect(eventService.deleteEvent(999)).rejects.toThrow(EventNotFound)
  })
})

describe('EventService.addSeats', () => {
  it('rejects an unknown event', async () => {
    const { eventService } = createEventService()

    await expect(eventService.addSeats(999, 10)).rejects.toThrow(
      EventNotFound,
    )
  })

  it('returns the event with increased seats', async () => {
    const { eventService } = createEventService()
    const created = await eventService.createEvent(
      buildEventDetails({ seatsAvailable: 50 }),
    )

    const updated = await eventService.addSeats(created.id!, 25)

    expect(updated.seatsAvailable).toBe(75)
  })
})

describe('EventService.listUpcoming', () => {
  it('returns only events after the clock time', async () => {
    const { eventService, eventRepository } = createEventService()
    await eventRepository.create(
      Event.fromPersistence({
        ...buildEventDetails({
          code: 'PAST-1',
          startsAt: new Date(FIXED_NOW.getTime() - 1000),
        }),
        id: 1,
      }),
    )
    const future = await eventService.createEvent(
      buildEventDetails({ code: 'FUT-1' }),
    )

    const events = await eventService.listUpcoming()

    expect(events).toEqual([future])
  })
})

describe('EventService.searchEvents', () => {
  it('applies the criteria with the clock time', async () => {
    const { eventService } = createEventService()
    const match = await eventService.createEvent(
      buildEventDetails({ code: 'CONC-1', name: 'Rock Night', category: 'CONCERT' }),
    )
    await eventService.createEvent(
      buildEventDetails({ code: 'CONF-1', name: 'Tech Conf', category: 'CONFERENCE' }),
    )

    const events = await eventService.searchEvents({
      name: 'rock',
      category: 'CONCERT',
    })

    expect(events).toEqual([match])
  })
})
