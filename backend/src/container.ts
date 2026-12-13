import type { Clock } from './application/clock.js'
import { AuthService } from './application/services/auth-service.js'
import { BookingService } from './application/services/booking-service.js'
import { EventService } from './application/services/event-service.js'
import type { AppConfig } from './config.js'
import { BcryptPasswordHasher } from './infrastructure/auth/bcrypt-password-hasher.js'
import { JwtTokenService } from './infrastructure/auth/jwt-token-service.js'
import { createPrismaClient } from './infrastructure/prisma/prisma-client.js'
import { PrismaBookingRepository } from './infrastructure/prisma/prisma-booking-repository.js'
import { PrismaEventRepository } from './infrastructure/prisma/prisma-event-repository.js'
import { PrismaUserRepository } from './infrastructure/prisma/prisma-user-repository.js'
import { SystemClock } from './infrastructure/system-clock.js'

export function buildContainer(
  config: AppConfig,
  overrides?: { clock?: Clock },
) {
  const clock = overrides?.clock ?? new SystemClock()
  const prisma = createPrismaClient(config.DATABASE_URL)
  const userRepository = new PrismaUserRepository(prisma)
  const eventRepository = new PrismaEventRepository(prisma)
  const bookingRepository = new PrismaBookingRepository(prisma)
  const passwordHasher = new BcryptPasswordHasher()
  const tokenService = new JwtTokenService(
    config.JWT_SECRET,
    config.JWT_EXPIRES_IN,
  )
  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService,
  )
  const eventService = new EventService(
    eventRepository,
    bookingRepository,
    clock,
  )
  const bookingService = new BookingService(
    eventRepository,
    bookingRepository,
    clock,
  )

  return { prisma, authService, eventService, bookingService, tokenService }
}
