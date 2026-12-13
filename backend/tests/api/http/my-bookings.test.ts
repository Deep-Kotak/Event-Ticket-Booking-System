import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../../src/app.js'
import { loadConfig } from '../../../src/config.js'
import { buildContainer } from '../../../src/container.js'
import { FIXED_NOW } from '../../support/builders.js'
import {
  insertBooking,
  insertEvent,
  insertUser,
  tokenFor,
} from '../../support/db-builders.js'
import { FixedClock } from '../../support/fixed-clock.js'
import { resetDatabase } from '../../support/reset-database.js'

const config = loadConfig()
const container = buildContainer(config, { clock: new FixedClock(FIXED_NOW) })
const app = createApp(container)

beforeEach(async () => {
  await resetDatabase(container.prisma)
})

afterAll(async () => {
  await container.prisma.$disconnect()
})

describe('GET /api/bookings/me', () => {
  it('returns 200 with only the caller bookings and event summary', async () => {
    const user1 = await insertUser(container.prisma, { role: 'USER' })
    const user2 = await insertUser(container.prisma, { role: 'USER' })
    const token1 = tokenFor(user1)
    const event = await insertEvent(container.prisma, {
      code: 'CONC-1',
      name: 'New Year Concert',
    })
    const booking1 = await insertBooking(container.prisma, {
      userId: user1.id,
      eventId: event.id,
      tickets: 2,
      totalPricePaise: 99900,
    })
    await insertBooking(container.prisma, {
      userId: user2.id,
      eventId: event.id,
      tickets: 1,
      totalPricePaise: 49950,
    })

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${token1}`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      bookings: [
        {
          id: booking1.id,
          eventId: event.id,
          tickets: 2,
          totalPricePaise: 99900,
          status: 'CONFIRMED',
          bookedAt: booking1.bookedAt.toISOString(),
          event: {
            code: 'CONC-1',
            name: 'New Year Concert',
            startsAt: event.startsAt.toISOString(),
          },
        },
      ],
    })
  })

  it('returns 401 AUTHENTICATION_REQUIRED without a token', async () => {
    const response = await request(app).get('/api/bookings/me')

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })
})

describe('POST /api/bookings/:id/cancel', () => {
  it('returns 200 with status CANCELLED and restores the event seats', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const event = await insertEvent(container.prisma, { seatsAvailable: 7 })
    const booking = await insertBooking(container.prisma, {
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPricePaise: 149850,
    })

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      booking: {
        id: booking.id,
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPricePaise: 149850,
        status: 'CANCELLED',
        bookedAt: booking.bookedAt.toISOString(),
      },
    })
    const updatedEvent = await container.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    })
    expect(updatedEvent.seatsAvailable).toBe(10)
  })

  it('returns 403 NOT_BOOKING_OWNER for another user booking', async () => {
    const owner = await insertUser(container.prisma, { role: 'USER' })
    const other = await insertUser(container.prisma, { role: 'USER' })
    const otherToken = tokenFor(other)
    const event = await insertEvent(container.prisma)
    const booking = await insertBooking(container.prisma, {
      userId: owner.id,
      eventId: event.id,
    })

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`)

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('NOT_BOOKING_OWNER')
  })

  it('returns 409 BOOKING_ALREADY_CANCELLED for a cancelled booking', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const event = await insertEvent(container.prisma)
    const booking = await insertBooking(container.prisma, {
      userId: user.id,
      eventId: event.id,
      status: 'CANCELLED',
    })

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('BOOKING_ALREADY_CANCELLED')
  })

  it('returns 409 EVENT_ALREADY_STARTED when the event has started', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const startedEvent = await insertEvent(container.prisma, {
      startsAt: new Date(FIXED_NOW.getTime() - 1000),
    })
    const booking = await insertBooking(container.prisma, {
      userId: user.id,
      eventId: startedEvent.id,
    })

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED')
  })

  it('returns 404 BOOKING_NOT_FOUND for an unknown id', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)

    const response = await request(app)
      .post('/api/bookings/9999/cancel')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('BOOKING_NOT_FOUND')
  })

  it('returns 400 VALIDATION_ERROR for a non-numeric id', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)

    const response = await request(app)
      .post('/api/bookings/abc/cancel')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})
