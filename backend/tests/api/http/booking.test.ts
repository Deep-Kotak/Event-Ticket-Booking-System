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
})
