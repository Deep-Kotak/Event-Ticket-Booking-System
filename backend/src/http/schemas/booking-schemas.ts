import { z } from 'zod'

export const bookBodySchema = z.object({
  tickets: z.number(),
})

export const bookingIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
})
