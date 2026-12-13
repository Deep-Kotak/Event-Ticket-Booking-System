import { Router } from 'express'
import type { BookingService } from '../../application/services/booking-service.js'
import type { TokenService } from '../../application/token-service.js'
import { BookingController } from '../controllers/booking-controller.js'
import { requireAuth } from '../middleware/require-auth.js'

export function createBookingRouter(
  bookingService: BookingService,
  tokenService: TokenService,
): Router {
  const router = Router()
  const controller = new BookingController(bookingService)
  const authenticate = requireAuth(tokenService)

  router.post('/events/:id/book', authenticate, controller.book)
  router.get('/bookings/me', authenticate, controller.listMyBookings)
  router.post('/bookings/:id/cancel', authenticate, controller.cancelBooking)

  return router
}
