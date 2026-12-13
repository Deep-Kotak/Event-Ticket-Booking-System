import { Prisma } from '../../../generated/prisma/client.js'
import { Event, type Category } from '../../domain/event.js'

type EventRow = {
  id: number
  code: string
  name: string
  venue: string
  category: Category
  startsAt: Date
  ticketPrice: Prisma.Decimal
  seatsAvailable: number
}

export function toEvent(row: EventRow): Event {
  return Event.fromPersistence({
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.startsAt,
    ticketPricePaise: row.ticketPrice.mul(100).toNumber(),
    seatsAvailable: row.seatsAvailable,
  })
}

export function paiseToDecimal(paise: number): Prisma.Decimal {
  return new Prisma.Decimal(paise).div(100)
}

export function toEventData(event: Event) {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    ticketPrice: paiseToDecimal(event.ticketPricePaise),
    seatsAvailable: event.seatsAvailable,
  }
}
