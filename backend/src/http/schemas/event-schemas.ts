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

function emptyToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value
}

const optionalTrimmedString = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1).optional(),
)

const optionalIsoDate = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .datetime()
    .transform((value) => new Date(value))
    .optional(),
)

const optionalNonNegativeInt = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().min(0).optional(),
)

export const searchQuerySchema = z
  .object({
    name: optionalTrimmedString,
    venue: optionalTrimmedString,
    category: z.preprocess(
      emptyToUndefined,
      z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']).optional(),
    ),
    startsFrom: optionalIsoDate,
    startsTo: optionalIsoDate,
    minPricePaise: optionalNonNegativeInt,
    maxPricePaise: optionalNonNegativeInt,
  })
  .superRefine((data, ctx) => {
    if (
      data.minPricePaise !== undefined &&
      data.maxPricePaise !== undefined &&
      data.minPricePaise > data.maxPricePaise
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['minPricePaise'],
        message: 'minPricePaise cannot exceed maxPricePaise',
      })
    }
    if (
      data.startsFrom !== undefined &&
      data.startsTo !== undefined &&
      data.startsFrom.getTime() > data.startsTo.getTime()
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['startsFrom'],
        message: 'startsFrom cannot be after startsTo',
      })
    }
  })
