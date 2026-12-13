import type {
  EventRepository,
  EventSearchCriteria,
} from '../../src/application/event-repository.js'
import { DuplicateEventCode } from '../../src/domain/errors.js'
import { Event } from '../../src/domain/event.js'

export class InMemoryEventRepository implements EventRepository {
  private readonly events: Event[] = []
  private nextId = 1

  async findById(id: number): Promise<Event | null> {
    return this.events.find((event) => event.id === id) ?? null
  }

  async findByCode(code: string): Promise<Event | null> {
    return this.events.find((event) => event.code === code) ?? null
  }

  async create(event: Event): Promise<Event> {
    if (this.events.some((existing) => existing.code === event.code)) {
      throw new DuplicateEventCode(event.code)
    }
    const saved = Event.fromPersistence({
      id: this.nextId++,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
      ticketPricePaise: event.ticketPricePaise,
      seatsAvailable: event.seatsAvailable,
    })
    this.events.push(saved)
    return saved
  }

  async update(event: Event): Promise<Event> {
    if (
      this.events.some(
        (existing) => existing.code === event.code && existing.id !== event.id,
      )
    ) {
      throw new DuplicateEventCode(event.code)
    }
    const index = this.events.findIndex((existing) => existing.id === event.id)
    this.events[index] = event
    return event
  }

  async delete(id: number): Promise<void> {
    const index = this.events.findIndex((existing) => existing.id === id)
    if (index !== -1) {
      this.events.splice(index, 1)
    }
  }

  async incrementSeats(id: number, seats: number): Promise<Event> {
    const index = this.events.findIndex((existing) => existing.id === id)
    const current = this.events[index]
    const updated = Event.fromPersistence({
      id: current.id!,
      code: current.code,
      name: current.name,
      venue: current.venue,
      category: current.category,
      startsAt: current.startsAt,
      ticketPricePaise: current.ticketPricePaise,
      seatsAvailable: current.seatsAvailable + seats,
    })
    this.events[index] = updated
    return updated
  }

  async search(criteria: EventSearchCriteria, now: Date): Promise<Event[]> {
    return this.events
      .filter((event) => matchesCriteria(event, criteria, now))
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.id! - b.id!)
  }
}

function matchesCriteria(
  event: Event,
  criteria: EventSearchCriteria,
  now: Date,
): boolean {
  if (event.startsAt.getTime() <= now.getTime()) return false
  if (
    criteria.name &&
    !event.name.toLowerCase().includes(criteria.name.toLowerCase())
  ) {
    return false
  }
  if (
    criteria.venue &&
    !event.venue.toLowerCase().includes(criteria.venue.toLowerCase())
  ) {
    return false
  }
  if (criteria.category && event.category !== criteria.category) return false
  if (
    criteria.startsFrom &&
    event.startsAt.getTime() < criteria.startsFrom.getTime()
  ) {
    return false
  }
  if (
    criteria.startsTo &&
    event.startsAt.getTime() > criteria.startsTo.getTime()
  ) {
    return false
  }
  if (
    criteria.minPricePaise !== undefined &&
    event.ticketPricePaise < criteria.minPricePaise
  ) {
    return false
  }
  if (
    criteria.maxPricePaise !== undefined &&
    event.ticketPricePaise > criteria.maxPricePaise
  ) {
    return false
  }
  return true
}
