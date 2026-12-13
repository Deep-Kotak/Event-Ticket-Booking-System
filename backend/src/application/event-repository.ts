import type { Category, Event } from '../domain/event.js'

export type EventSearchCriteria = {
  name?: string
  venue?: string
  category?: Category
  startsFrom?: Date
  startsTo?: Date
  minPricePaise?: number
  maxPricePaise?: number
}

export interface EventRepository {
  findById(id: number): Promise<Event | null>
  findByCode(code: string): Promise<Event | null>
  create(event: Event): Promise<Event>
  update(event: Event): Promise<Event>
  delete(id: number): Promise<void>
  incrementSeats(id: number, seats: number): Promise<Event>
  search(criteria: EventSearchCriteria, now: Date): Promise<Event[]>
}
