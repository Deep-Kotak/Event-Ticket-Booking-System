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
})
