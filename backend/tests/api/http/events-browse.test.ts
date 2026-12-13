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

describe('GET /api/events', () => {
  it('returns 200 with only upcoming events for a logged-in user', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    await insertEvent(container.prisma, {
      code: 'PAST-1',
      startsAt: new Date(FIXED_NOW.getTime() - 1000),
    })
    const upcoming = await insertEvent(container.prisma, {
      code: 'FUT-1',
      name: 'Future Concert',
      startsAt: new Date(FIXED_NOW.getTime() + 86_400_000),
    })

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body.events).toHaveLength(1)
    expect(response.body.events[0].id).toBe(upcoming.id)
    expect(response.body.events[0].code).toBe('FUT-1')
  })
})
