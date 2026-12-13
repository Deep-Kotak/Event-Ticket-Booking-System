import type { Request, Response } from 'express'
import type { BookingService } from '../../application/services/booking-service.js'
import type { Booking } from '../../domain/booking.js'
import { getAuth } from '../middleware/require-auth.js'
import { bookBodySchema } from '../schemas/booking-schemas.js'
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
