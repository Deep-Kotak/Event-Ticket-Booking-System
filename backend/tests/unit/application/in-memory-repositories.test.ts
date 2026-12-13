import { Event } from '../../../src/domain/event.js'
import { FIXED_NOW, buildEventDetails } from '../../support/builders.js'
import { runBookingRepositoryContract } from '../../support/contracts/booking-repository-contract.js'
import { runEventRepositoryContract } from '../../support/contracts/event-repository-contract.js'
import { runUserRepositoryContract } from '../../support/contracts/user-repository-contract.js'
import { InMemoryBookingRepository } from '../../support/in-memory-booking-repository.js'
import { InMemoryEventRepository } from '../../support/in-memory-event-repository.js'
import { InMemoryUserRepository } from '../../support/in-memory-user-repository.js'

runUserRepositoryContract(() => new InMemoryUserRepository())
runEventRepositoryContract(() => new InMemoryEventRepository())
runBookingRepositoryContract(() => {
  const eventRepository = new InMemoryEventRepository()
  const bookingRepository = new InMemoryBookingRepository(eventRepository)
  let nextUserId = 1
  return {
    bookingRepository,
    insertUser: async () => nextUserId++,
    insertEvent: async (overrides) => {
      const saved = await eventRepository.create(
        Event.create(buildEventDetails(overrides), FIXED_NOW),
      )
      return saved.id!
    },
    seatsOf: async (eventId) => {
      const event = await eventRepository.findById(eventId)
      return event!.seatsAvailable
    },
  }
})
