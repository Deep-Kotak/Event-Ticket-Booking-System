import { z } from 'zod'

export const bookBodySchema = z.object({
  tickets: z.number(),
})
