import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { DomainError } from '../../domain/errors.js'

const DOMAIN_ERROR_STATUS: Record<string, number> = {
  INVALID_TICKET_COUNT: 400,
  INVALID_SEAT_COUNT: 400,
  INVALID_EVENT_DETAILS: 400,
  AUTHENTICATION_REQUIRED: 401,
  INVALID_CREDENTIALS: 401,
  ADMIN_REQUIRED: 403,
  NOT_BOOKING_OWNER: 403,
  EVENT_NOT_FOUND: 404,
  BOOKING_NOT_FOUND: 404,
  DUPLICATE_EVENT_CODE: 409,
  EMAIL_ALREADY_REGISTERED: 409,
  INSUFFICIENT_SEATS: 409,
  EVENT_ALREADY_STARTED: 409,
  BOOKING_ALREADY_CANCELLED: 409,
  EVENT_HAS_BOOKINGS: 409,
}

function isMalformedJsonError(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    'status' in error &&
    (error as { status?: number }).status === 400
  )
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        })),
      },
    })
    return
  }

  if (isMalformedJsonError(error)) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid JSON request body',
        details: [{ field: 'body', message: 'Must be valid JSON' }],
      },
    })
    return
  }

  if (error instanceof DomainError) {
    const status = DOMAIN_ERROR_STATUS[error.code] ?? 500
    res.status(status).json({
      error: { code: error.code, message: error.message },
    })
    return
  }

  console.error(error)
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  })
}
