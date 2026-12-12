export type Category = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE'

export type EventDetails = {
  code: string
  name: string
  venue: string
  category: Category
  startsAt: Date
  ticketPricePaise: number
  seatsAvailable: number
}

export class Event {
  private constructor(
    readonly id: number | null,
    readonly code: string,
    readonly name: string,
    readonly venue: string,
    readonly category: Category,
    readonly startsAt: Date,
    readonly ticketPricePaise: number,
    readonly seatsAvailable: number,
  ) {}

  static create(details: EventDetails, now: Date): Event {
    const code = details.code.trim().toUpperCase()
    return new Event(
      null,
      code,
      details.name,
      details.venue,
      details.category,
      details.startsAt,
      details.ticketPricePaise,
      details.seatsAvailable,
    )
  }
}
