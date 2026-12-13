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

const VALID_EVENT_BODY = {
  code: 'conc-2027-01',
  name: 'New Year Concert',
  venue: 'City Arena',
  category: 'CONCERT',
  startsAt: '2027-01-08T00:00:00.000Z',
  ticketPricePaise: 49950,
  seatsAvailable: 100,
}

beforeEach(async () => {
  await resetDatabase(container.prisma)
})

afterAll(async () => {
  await container.prisma.$disconnect()
})

describe('POST /api/events', () => {
  it('returns 201 with the event for an admin', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_EVENT_BODY)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      event: {
        id: 1,
        code: 'CONC-2027-01',
        name: 'New Year Concert',
        venue: 'City Arena',
        category: 'CONCERT',
        startsAt: '2027-01-08T00:00:00.000Z',
        ticketPricePaise: 49950,
        seatsAvailable: 100,
      },
    })
  })

  it.each([
    { label: 'without a token', header: undefined },
    { label: 'with an invalid token', header: 'Bearer invalid.token.value' },
  ])('returns 401 AUTHENTICATION_REQUIRED $label', async ({ header }) => {
    const req = request(app).post('/api/events').send(VALID_EVENT_BODY)
    if (header) {
      req.set('Authorization', header)
    }

    const response = await req

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })

  it('returns 403 ADMIN_REQUIRED for a regular user', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_EVENT_BODY)

    expect(response.status).toBe(403)
    expect(response.body.error.code).toBe('ADMIN_REQUIRED')
  })

  it('returns 400 VALIDATION_ERROR with details for an invalid body', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...VALID_EVENT_BODY, category: 'INVALID', startsAt: 'bad-date' })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
    const fields = response.body.error.details.map(
      (detail: { field: string }) => detail.field,
    )
    expect(fields).toContain('category')
    expect(fields).toContain('startsAt')
  })

  it('returns 409 DUPLICATE_EVENT_CODE for a duplicate code', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    await insertEvent(container.prisma, { code: 'CONC-2027-01' })

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_EVENT_BODY)

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE')
  })
})

describe('PUT /api/events/:id', () => {
  it('returns 200 with the updated event', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    const event = await insertEvent(container.prisma, { code: 'OLD-1' })

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ...VALID_EVENT_BODY, name: 'Updated Concert' })

    expect(response.status).toBe(200)
    expect(response.body.event.id).toBe(event.id)
    expect(response.body.event.name).toBe('Updated Concert')
  })

  it('returns 404 EVENT_NOT_FOUND for an unknown id', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)

    const response = await request(app)
      .put('/api/events/9999')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_EVENT_BODY)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND')
  })

  it('returns 409 EVENT_ALREADY_STARTED for an event that has started', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    const startedEvent = await insertEvent(container.prisma, {
      startsAt: new Date(FIXED_NOW.getTime() - 1000),
    })

    const response = await request(app)
      .put(`/api/events/${startedEvent.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_EVENT_BODY)

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED')
  })

  it('returns 400 VALIDATION_ERROR for a non-numeric :id', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)

    const response = await request(app)
      .put('/api/events/abc')
      .set('Authorization', `Bearer ${token}`)
      .send(VALID_EVENT_BODY)

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('VALIDATION_ERROR')
  })
})

describe('DELETE /api/events/:id', () => {
  it('returns 204 for an event without bookings', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    const event = await insertEvent(container.prisma)

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(204)
  })

  it('returns 409 EVENT_HAS_BOOKINGS for an event with a booking', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    const event = await insertEvent(container.prisma)
    await insertBooking(container.prisma, {
      userId: admin.id,
      eventId: event.id,
    })

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS')
  })
})

describe('POST /api/events/:id/add-seats', () => {
  it('returns 200 with increased seats', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    const event = await insertEvent(container.prisma, { seatsAvailable: 50 })

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 25 })

    expect(response.status).toBe(200)
    expect(response.body.event.seatsAvailable).toBe(75)
  })

  it('returns 400 INVALID_SEAT_COUNT for 0 seats', async () => {
    const admin = await insertUser(container.prisma, { role: 'ADMIN' })
    const token = tokenFor(admin)
    const event = await insertEvent(container.prisma, { seatsAvailable: 50 })

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 0 })

    expect(response.status).toBe(400)
    expect(response.body.error.code).toBe('INVALID_SEAT_COUNT')
  })
})
