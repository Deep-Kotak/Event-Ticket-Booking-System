import { z } from 'zod'

export const eventBodySchema = z.object({
  code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
  startsAt: z.string().datetime().transform((value) => new Date(value)),
  ticketPricePaise: z.number(),
  seatsAvailable: z.number(),
})

export const addSeatsBodySchema = z.object({
  seats: z.number(),
})

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})
