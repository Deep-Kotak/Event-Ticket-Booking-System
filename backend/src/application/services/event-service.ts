import { DuplicateEventCode } from '../../domain/errors.js'
import { Event, type EventDetails } from '../../domain/event.js'
import type { BookingRepository } from '../booking-repository.js'
import type { Clock } from '../clock.js'
import { EventHasBookings, EventNotFound } from '../errors.js'
import type {
  EventRepository,
  EventSearchCriteria,
} from '../event-repository.js'

export class EventService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly bookingRepository: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async createEvent(details: EventDetails): Promise<Event> {
    const event = Event.create(details, this.clock.now())
    const existing = await this.eventRepository.findByCode(event.code)
    if (existing) {
      throw new DuplicateEventCode(event.code)
    }
    return this.eventRepository.create(event)
  }

  async updateEvent(id: number, details: EventDetails): Promise<Event> {
    const event = await this.eventRepository.findById(id)
    if (!event) {
      throw new EventNotFound(id)
    }
    const updated = event.update(details, this.clock.now())
    const existing = await this.eventRepository.findByCode(updated.code)
    if (existing && existing.id !== id) {
      throw new DuplicateEventCode(updated.code)
    }
    return this.eventRepository.update(updated)
  }

  async deleteEvent(id: number): Promise<void> {
    const event = await this.eventRepository.findById(id)
    if (!event) {
      throw new EventNotFound(id)
    }
    const hasBookings = await this.bookingRepository.existsForEvent(id)
    if (hasBookings) {
      throw new EventHasBookings(id)
    }
    await this.eventRepository.delete(id)
  }

  async addSeats(id: number, seats: number): Promise<Event> {
    const event = await this.eventRepository.findById(id)
    if (!event) {
      throw new EventNotFound(id)
    }
    event.addSeats(seats, this.clock.now())
    return this.eventRepository.incrementSeats(id, seats)
  }

  async listUpcoming(): Promise<Event[]> {
    return this.eventRepository.search({}, this.clock.now())
  }

  async searchEvents(criteria: EventSearchCriteria): Promise<Event[]> {
    return this.eventRepository.search(criteria, this.clock.now())
  }
}
