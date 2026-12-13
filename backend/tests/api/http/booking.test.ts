import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../../src/app.js'
import { loadConfig } from '../../../src/config.js'
import { buildContainer } from '../../../src/container.js'
import { FIXED_NOW } from '../../support/builders.js'
import { insertEvent, insertUser, tokenFor } from '../../support/db-builders.js'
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

describe('POST /api/events/:id/book', () => {
  it('returns 201 with the booking and totalPricePaise, and decreases seats', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const event = await insertEvent(container.prisma, {
      seatsAvailable: 10,
      ticketPricePaise: 49950,
    })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      booking: {
        id: 1,
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPricePaise: 149850,
        status: 'CONFIRMED',
        bookedAt: FIXED_NOW.toISOString(),
      },
    })
    const updatedEvent = await container.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    })
    expect(updatedEvent.seatsAvailable).toBe(7)
  })

  it('returns 400 INVALID_TICKET_COUNT for 0 tickets and leaves seats unchanged', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const event = await insertEvent(container.prisma, { seatsAvailable: 10 })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 0 })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_TICKET_COUNT')
    const unchanged = await container.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    })
    expect(unchanged.seatsAvailable).toBe(10)
  })

  it('returns 400 VALIDATION_ERROR when tickets is not a number', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const event = await insertEvent(container.prisma)

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 'two' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    expect(response.body.error.details[0].field).toBe('tickets')
  })

  it('returns 409 INSUFFICIENT_SEATS when tickets exceed seats and leaves seats unchanged', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const event = await insertEvent(container.prisma, { seatsAvailable: 2 })

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 5 })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('INSUFFICIENT_SEATS')
    const unchanged = await container.prisma.event.findUniqueOrThrow({
      where: { id: event.id },
    })
    expect(unchanged.seatsAvailable).toBe(2)
  })

  it('returns 409 EVENT_ALREADY_STARTED for an event that has started', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const started = await insertEvent(container.prisma, {
      startsAt: new Date(FIXED_NOW.getTime() - 1000),
    })

    const response = await request(app)
      .post(`/api/events/${started.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED')
  })

  it('returns 404 EVENT_NOT_FOUND for an unknown event', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)

    const response = await request(app)
      .post('/api/events/9999/book')
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 })

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND')
  })

  it('returns 401 AUTHENTICATION_REQUIRED without a token', async () => {
    const event = await insertEvent(container.prisma)

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 1 })

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })
})
