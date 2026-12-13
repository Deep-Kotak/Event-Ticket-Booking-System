import { Prisma, type PrismaClient } from '../../generated/prisma/client.js'
import type { Role } from '../../src/application/user-repository.js'
import type { EventDetails } from '../../src/domain/event.js'
import { BcryptPasswordHasher } from '../../src/infrastructure/auth/bcrypt-password-hasher.js'
import { JwtTokenService } from '../../src/infrastructure/auth/jwt-token-service.js'
import { buildEventDetails } from './builders.js'

let cachedHash: Promise<string> | null = null
let userSequence = 1
let eventSequence = 1

function getTestPasswordHash(): Promise<string> {
  if (!cachedHash) {
    cachedHash = new BcryptPasswordHasher().hash('password123')
  }
  return cachedHash
}

export async function insertUser(
  prisma: PrismaClient,
  overrides: { name?: string; email?: string; role?: Role } = {},
) {
  const seq = userSequence++
  const passwordHash = await getTestPasswordHash()
  return prisma.user.create({
    data: {
      name: overrides.name ?? `User ${seq}`,
      email: overrides.email ?? `user-${seq}@example.com`,
      passwordHash,
      role: overrides.role ?? 'USER',
    },
  })
}

export async function insertEvent(
  prisma: PrismaClient,
  overrides: Partial<EventDetails> = {},
) {
  const seq = eventSequence++
  const details = buildEventDetails({
    code: `EVT-${seq}`,
    ...overrides,
  })
  return prisma.event.create({
    data: {
      code: details.code,
      name: details.name,
      venue: details.venue,
      category: details.category,
      startsAt: details.startsAt,
      ticketPrice: new Prisma.Decimal(details.ticketPricePaise).div(100),
      seatsAvailable: details.seatsAvailable,
    },
  })
}

export async function insertBooking(
  prisma: PrismaClient,
  overrides: {
    userId: number
    eventId: number
    tickets?: number
    totalPricePaise?: number
    status?: 'CONFIRMED' | 'CANCELLED'
  },
) {
  const tickets = overrides.tickets ?? 2
  const totalPricePaise = overrides.totalPricePaise ?? 99900
  return prisma.booking.create({
    data: {
      userId: overrides.userId,
      eventId: overrides.eventId,
      tickets,
      totalPrice: new Prisma.Decimal(totalPricePaise).div(100),
      status: overrides.status ?? 'CONFIRMED',
    },
  })
}

export function tokenFor(user: { id: number; role: Role }): string {
  const secret = process.env.JWT_SECRET!
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '8h'
  return new JwtTokenService(secret, expiresIn).issue({
    userId: user.id,
    role: user.role,
  })
}
