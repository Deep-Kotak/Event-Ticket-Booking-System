import type { Request, Response } from 'express'
import type { EventService } from '../../application/services/event-service.js'
import type { Event } from '../../domain/event.js'
import {
  addSeatsBodySchema,
  eventBodySchema,
  idParamSchema,
} from '../schemas/event-schemas.js'

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const details = eventBodySchema.parse(req.body)
    const event = await this.eventService.createEvent(details)
    res.status(201).json({ event: formatEvent(event) })
  }

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = idParamSchema.parse(req.params)
    const details = eventBodySchema.parse(req.body)
    const event = await this.eventService.updateEvent(id, details)
    res.status(200).json({ event: formatEvent(event) })
  }

  delete = async (req: Request, res: Response): Promise<void> => {
    const { id } = idParamSchema.parse(req.params)
    await this.eventService.deleteEvent(id)
    res.status(204).send()
  }

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { id } = idParamSchema.parse(req.params)
    const { seats } = addSeatsBodySchema.parse(req.body)
    const event = await this.eventService.addSeats(id, seats)
    res.status(200).json({ event: formatEvent(event) })
  }
}

function formatEvent(event: Event) {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPricePaise: event.ticketPricePaise,
    seatsAvailable: event.seatsAvailable,
  }
}
