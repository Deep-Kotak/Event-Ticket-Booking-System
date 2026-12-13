import express, { type Express } from 'express'
import type { AuthService } from './application/services/auth-service.js'
import type { BookingService } from './application/services/booking-service.js'
import type { EventService } from './application/services/event-service.js'
import type { TokenService } from './application/token-service.js'
import { errorHandler } from './http/middleware/error-handler.js'
import { createAuthRouter } from './http/routes/auth-routes.js'
import { createBookingRouter } from './http/routes/booking-routes.js'
import { createEventRouter } from './http/routes/event-routes.js'

export function createApp(dependencies: {
  authService: AuthService
  eventService?: EventService
  bookingService?: BookingService
  tokenService?: TokenService
}): Express {
  const app = express()

  app.use(express.json())
  app.use('/api/auth', createAuthRouter(dependencies.authService))
  if (dependencies.eventService && dependencies.tokenService) {
    app.use(
      '/api/events',
      createEventRouter(dependencies.eventService, dependencies.tokenService),
    )
  }
  if (dependencies.bookingService && dependencies.tokenService) {
    app.use(
      '/api',
      createBookingRouter(
        dependencies.bookingService,
        dependencies.tokenService,
      ),
    )
  }
  app.use(errorHandler)

  return app
}
