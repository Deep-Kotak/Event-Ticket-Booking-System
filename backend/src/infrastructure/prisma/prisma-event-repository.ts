import type { PrismaClient } from '../../../generated/prisma/client.js'
import { EventHasBookings } from '../../application/errors.js'
import type { EventRepository } from '../../application/event-repository.js'
import { DuplicateEventCode } from '../../domain/errors.js'
import type { Event } from '../../domain/event.js'
import { toEvent, toEventData } from './mappers.js'
import {
  isForeignKeyViolation,
  isUniqueConstraintViolation,
} from './prisma-errors.js'

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: number): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { id } })
    return row ? toEvent(row) : null
  }

  async findByCode(code: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { code } })
    return row ? toEvent(row) : null
  }

  async create(event: Event): Promise<Event> {
    try {
      const row = await this.prisma.event.create({ data: toEventData(event) })
      return toEvent(row)
    } catch (error) {
      if (isUniqueConstraintViolation(error, 'code')) {
        throw new DuplicateEventCode(event.code)
      }
      throw error
    }
  }

  async update(event: Event): Promise<Event> {
    try {
      const row = await this.prisma.event.update({
        where: { id: event.id! },
        data: toEventData(event),
      })
      return toEvent(row)
    } catch (error) {
      if (isUniqueConstraintViolation(error, 'code')) {
        throw new DuplicateEventCode(event.code)
      }
      throw error
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await this.prisma.event.delete({ where: { id } })
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new EventHasBookings(id)
      }
      throw error
    }
  }

  async incrementSeats(id: number, seats: number): Promise<Event> {
    const row = await this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    })
    return toEvent(row)
  }

  async search(): Promise<Event[]> {
    throw new Error('Not implemented')
  }
}
