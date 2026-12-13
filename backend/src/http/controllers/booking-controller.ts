import type { Request, Response } from 'express'
import type { BookingWithEvent } from '../../application/booking-repository.js'
import type { BookingService } from '../../application/services/booking-service.js'
import type { Booking } from '../../domain/booking.js'
import { getAuth } from '../middleware/require-auth.js'
import { bookBodySchema, bookingIdParamSchema } from '../schemas/booking-schemas.js'
import { idParamSchema } from '../schemas/event-schemas.js'

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const { userId } = getAuth(res)
    const { id: eventId } = idParamSchema.parse(req.params)
    const { tickets } = bookBodySchema.parse(req.body)
    const booking = await this.bookingService.bookTickets(
      userId,
      eventId,
      tickets,
    )
    res.status(201).json({ booking: formatBooking(booking) })
  }

  listMyBookings = async (_req: Request, res: Response): Promise<void> => {
    const { userId } = getAuth(res)
    const bookings = await this.bookingService.listMyBookings(userId)
    res.status(200).json({ bookings: bookings.map(formatBookingWithEvent) })
  }

  cancelBooking = async (req: Request, res: Response): Promise<void> => {
    const { userId } = getAuth(res)
    const { id: bookingId } = bookingIdParamSchema.parse(req.params)
    const booking = await this.bookingService.cancelBooking(userId, bookingId)
    res.status(200).json({ booking: formatBooking(booking) })
  }
}

function formatBooking(booking: Booking) {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPricePaise: booking.totalPricePaise,
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
  }
}

function formatBookingWithEvent({ booking, event }: BookingWithEvent) {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPricePaise: booking.totalPricePaise,
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    event: {
      code: event.code,
      name: event.name,
      startsAt: event.startsAt.toISOString(),
    },
  }
}
