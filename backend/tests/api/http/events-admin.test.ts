import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../../src/app.js'
import { loadConfig } from '../../../src/config.js'
import { buildContainer } from '../../../src/container.js'
import { FIXED_NOW } from '../../support/builders.js'
import { insertUser, tokenFor } from '../../support/db-builders.js'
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
})
