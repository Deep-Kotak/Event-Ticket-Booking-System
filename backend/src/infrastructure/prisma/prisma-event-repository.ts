import type { Prisma, PrismaClient } from '../../../generated/prisma/client.js'
import { EventHasBookings } from '../../application/errors.js'
import type {
  EventRepository,
  EventSearchCriteria,
} from '../../application/event-repository.js'
import { DuplicateEventCode } from '../../domain/errors.js'
import type { Event } from '../../domain/event.js'
import { paiseToDecimal, toEvent, toEventData } from './mappers.js'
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

  async search(criteria: EventSearchCriteria, now: Date): Promise<Event[]> {
    const conditions: Prisma.EventWhereInput[] = [{ startsAt: { gt: now } }]
    if (criteria.name) {
      conditions.push({ name: { contains: criteria.name, mode: 'insensitive' } })
    }
    if (criteria.venue) {
      conditions.push({
        venue: { contains: criteria.venue, mode: 'insensitive' },
      })
    }
    if (criteria.category) {
      conditions.push({ category: criteria.category })
    }
    if (criteria.startsFrom) {
      conditions.push({ startsAt: { gte: criteria.startsFrom } })
    }
    if (criteria.startsTo) {
      conditions.push({ startsAt: { lte: criteria.startsTo } })
    }
    if (criteria.minPricePaise !== undefined) {
      conditions.push({
        ticketPrice: { gte: paiseToDecimal(criteria.minPricePaise) },
      })
    }
    if (criteria.maxPricePaise !== undefined) {
      conditions.push({
        ticketPrice: { lte: paiseToDecimal(criteria.maxPricePaise) },
      })
    }

    const rows = await this.prisma.event.findMany({
      where: { AND: conditions },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    })
    return rows.map(toEvent)
  }
}
