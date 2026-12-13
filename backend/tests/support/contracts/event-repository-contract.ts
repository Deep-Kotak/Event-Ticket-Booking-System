import { describe, expect, it } from 'vitest'
import type { EventRepository } from '../../../src/application/event-repository.js'
import { DuplicateEventCode } from '../../../src/domain/errors.js'
import { Event } from '../../../src/domain/event.js'
import { FIXED_NOW, buildEventDetails } from '../builders.js'

export function runEventRepositoryContract(
  createRepository: () => Promise<EventRepository> | EventRepository,
): void {
  describe('EventRepository contract', () => {
    it('saves an event and finds it by id and by code, returning null when missing', async () => {
      const repository = await createRepository()
      const event = Event.create(buildEventDetails(), FIXED_NOW)

      const saved = await repository.create(event)
      const byId = await repository.findById(saved.id!)
      const byCode = await repository.findByCode(saved.code)
      const missingById = await repository.findById(9999)
      const missingByCode = await repository.findByCode('NO-SUCH-CODE')

      expect(saved.id).toBeTypeOf('number')
      expect(byId).toEqual(saved)
      expect(byCode).toEqual(saved)
      expect(missingById).toBeNull()
      expect(missingByCode).toBeNull()
    })

    it('throws DuplicateEventCode on create with a duplicate code', async () => {
      const repository = await createRepository()
      await repository.create(
        Event.create(buildEventDetails({ code: 'CONC-2027-01' }), FIXED_NOW),
      )

      await expect(
        repository.create(
          Event.create(buildEventDetails({ code: 'CONC-2027-01' }), FIXED_NOW),
        ),
      ).rejects.toThrow(DuplicateEventCode)
    })

    it('increments seats and returns the updated event', async () => {
      const repository = await createRepository()
      const saved = await repository.create(
        Event.create(buildEventDetails({ seatsAvailable: 40 }), FIXED_NOW),
      )

      const updated = await repository.incrementSeats(saved.id!, 15)

      expect(updated.seatsAvailable).toBe(55)
    })

    it('returns only upcoming events ordered by startsAt for empty criteria', async () => {
      const repository = await createRepository()
      const past = Event.fromPersistence({
        ...buildEventDetails({
          code: 'PAST-1',
          startsAt: new Date(FIXED_NOW.getTime() - 1000),
        }),
        id: 0,
      })
      const later = Event.create(
        buildEventDetails({
          code: 'LATER-1',
          startsAt: new Date(FIXED_NOW.getTime() + 2 * 86_400_000),
        }),
        FIXED_NOW,
      )
      const sooner = Event.create(
        buildEventDetails({
          code: 'SOONER-1',
          startsAt: new Date(FIXED_NOW.getTime() + 86_400_000),
        }),
        FIXED_NOW,
      )
      await repository.create(past)
      const savedLater = await repository.create(later)
      const savedSooner = await repository.create(sooner)

      const results = await repository.search({}, FIXED_NOW)

      expect(results).toEqual([savedSooner, savedLater])
    })

    it('matches name contains in any letter case', async () => {
      const repository = await createRepository()
      const match = await repository.create(
        Event.create(
          buildEventDetails({ code: 'ROCK-1', name: 'Summer Rock Festival' }),
          FIXED_NOW,
        ),
      )
      await repository.create(
        Event.create(
          buildEventDetails({ code: 'JAZZ-1', name: 'Jazz Evening' }),
          FIXED_NOW,
        ),
      )

      const results = await repository.search({ name: 'rOcK' }, FIXED_NOW)

      expect(results).toEqual([match])
    })

    it('matches venue contains', async () => {
      const repository = await createRepository()
      const match = await repository.create(
        Event.create(
          buildEventDetails({ code: 'V-1', venue: 'Grand City Arena' }),
          FIXED_NOW,
        ),
      )
      await repository.create(
        Event.create(
          buildEventDetails({ code: 'V-2', venue: 'Town Hall' }),
          FIXED_NOW,
        ),
      )

      const results = await repository.search({ venue: 'city' }, FIXED_NOW)

      expect(results).toEqual([match])
    })

    it('matches category exactly', async () => {
      const repository = await createRepository()
      const match = await repository.create(
        Event.create(
          buildEventDetails({ code: 'C-1', category: 'SPORTS' }),
          FIXED_NOW,
        ),
      )
      await repository.create(
        Event.create(
          buildEventDetails({ code: 'C-2', category: 'THEATRE' }),
          FIXED_NOW,
        ),
      )

      const results = await repository.search({ category: 'SPORTS' }, FIXED_NOW)

      expect(results).toEqual([match])
    })

    it('matches date range inclusively on both ends', async () => {
      const repository = await createRepository()
      const day1 = new Date(FIXED_NOW.getTime() + 86_400_000)
      const day2 = new Date(FIXED_NOW.getTime() + 2 * 86_400_000)
      const day3 = new Date(FIXED_NOW.getTime() + 3 * 86_400_000)
      const day4 = new Date(FIXED_NOW.getTime() + 4 * 86_400_000)
      const e1 = await repository.create(
        Event.create(buildEventDetails({ code: 'D-1', startsAt: day1 }), FIXED_NOW),
      )
      const e2 = await repository.create(
        Event.create(buildEventDetails({ code: 'D-2', startsAt: day2 }), FIXED_NOW),
      )
      const e3 = await repository.create(
        Event.create(buildEventDetails({ code: 'D-3', startsAt: day3 }), FIXED_NOW),
      )
      await repository.create(
        Event.create(buildEventDetails({ code: 'D-4', startsAt: day4 }), FIXED_NOW),
      )

      const results = await repository.search(
        { startsFrom: day1, startsTo: day3 },
        FIXED_NOW,
      )

      expect(results).toEqual([e1, e2, e3])
    })

    it('matches price range in paise inclusively on both ends', async () => {
      const repository = await createRepository()
      const p100 = await repository.create(
        Event.create(
          buildEventDetails({ code: 'P-1', ticketPricePaise: 10000 }),
          FIXED_NOW,
        ),
      )
      const p200 = await repository.create(
        Event.create(
          buildEventDetails({ code: 'P-2', ticketPricePaise: 20000 }),
          FIXED_NOW,
        ),
      )
      await repository.create(
        Event.create(
          buildEventDetails({ code: 'P-3', ticketPricePaise: 30000 }),
          FIXED_NOW,
        ),
      )

      const results = await repository.search(
        { minPricePaise: 10000, maxPricePaise: 20000 },
        FIXED_NOW,
      )

      expect(results).toEqual([p100, p200])
    })

    it('requires all combined filters to match', async () => {
      const repository = await createRepository()
      const match = await repository.create(
        Event.create(
          buildEventDetails({
            code: 'M-1',
            name: 'Indie Rock',
            venue: 'Blue Hall',
            category: 'CONCERT',
            ticketPricePaise: 15000,
          }),
          FIXED_NOW,
        ),
      )
      await repository.create(
        Event.create(
          buildEventDetails({
            code: 'M-2',
            name: 'Indie Rock',
            venue: 'Red Hall',
            category: 'CONCERT',
            ticketPricePaise: 15000,
          }),
          FIXED_NOW,
        ),
      )

      const results = await repository.search(
        {
          name: 'indie',
          venue: 'blue',
          category: 'CONCERT',
          minPricePaise: 10000,
          maxPricePaise: 20000,
        },
        FIXED_NOW,
      )

      expect(results).toEqual([match])
    })
  })
}
