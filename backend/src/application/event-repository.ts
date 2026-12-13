import type { Event } from '../domain/event.js'

export interface EventRepository {
  findById(id: number): Promise<Event | null>
  findByCode(code: string): Promise<Event | null>
  create(event: Event): Promise<Event>
  update(event: Event): Promise<Event>
  delete(id: number): Promise<void>
  incrementSeats(id: number, seats: number): Promise<Event>
}
