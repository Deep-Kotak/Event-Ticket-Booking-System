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

  it('returns 401 AUTHENTICATION_REQUIRED without a token', async () => {
    const response = await request(app).get('/api/events')

    expect(response.status).toBe(401)
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED')
  })
})

describe('GET /api/events/search', () => {
  it('returns 200 with only matching events', async () => {
    const user = await insertUser(container.prisma, { role: 'USER' })
    const token = tokenFor(user)
    const match = await insertEvent(container.prisma, {
      code: 'MATCH-1',
      name: 'Indie Rock Night',
      venue: 'Blue Hall',
      category: 'CONCERT',
      ticketPricePaise: 15000,
    })
    await insertEvent(container.prisma, {
      code: 'OTHER-1',
      name: 'Tech Summit',
      venue: 'Blue Hall',
      category: 'CONFERENCE',
      ticketPricePaise: 15000,
    })

    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', `Bearer ${token}`)
      .query({
        name: 'indie',
        category: 'CONCERT',
        minPricePaise: '10000',
        maxPricePaise: '20000',
        venue: '',
      })

    expect(response.status).toBe(200)
    expect(response.body.events).toHaveLength(1)
    expect(response.body.events[0].id).toBe(match.id)
  })

  it.each([
    {
      label: 'bad startsFrom date',
      query: { startsFrom: 'not-a-date' },
      field: 'startsFrom',
    },
    {
      label: 'unknown category',
      query: { category: 'FESTIVAL' },
      field: 'category',
    },
    {
      label: 'negative minPricePaise',
      query: { minPricePaise: '-10' },
      field: 'minPricePaise',
    },
    {
      label: 'minPricePaise > maxPricePaise',
      query: { minPricePaise: '5000', maxPricePaise: '1000' },
      field: 'minPricePaise',
    },
    {
      label: 'startsFrom > startsTo',
      query: {
        startsFrom: '2027-02-02T00:00:00.000Z',
        startsTo: '2027-02-01T00:00:00.000Z',
      },
      field: 'startsFrom',
    },
  ])(
    'returns 400 VALIDATION_ERROR for $label',
    async ({ query, field }) => {
      const user = await insertUser(container.prisma, { role: 'USER' })
      const token = tokenFor(user)

      const response = await request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${token}`)
        .query(query)

      expect(response.status).toBe(400)
      expect(response.body.error.code).toBe('VALIDATION_ERROR')
      const fields = response.body.error.details.map(
        (detail: { field: string }) => detail.field,
      )
      expect(fields).toContain(field)
    },
  )
})
