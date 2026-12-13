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
  })
}
