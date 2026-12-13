import { describe, expect, it } from 'vitest'
import type { BookingRepository } from '../../../src/application/booking-repository.js'
import { Booking } from '../../../src/domain/booking.js'
import { InsufficientSeats } from '../../../src/domain/errors.js'
import type { EventDetails } from '../../../src/domain/event.js'
import { FIXED_NOW } from '../builders.js'

export type BookingRepositoryContractContext = {
  bookingRepository: BookingRepository
  insertUser: () => Promise<number>
  insertEvent: (overrides?: Partial<EventDetails>) => Promise<number>
  seatsOf: (eventId: number) => Promise<number>
}

export function runBookingRepositoryContract(
  createContext: () =>
    | Promise<BookingRepositoryContractContext>
    | BookingRepositoryContractContext,
): void {
  describe('BookingRepository contract', () => {
    it('decreases seats by tickets and returns the saved booking with an id', async () => {
      const { bookingRepository, insertUser, insertEvent, seatsOf } =
        await createContext()
      const userId = await insertUser()
      const eventId = await insertEvent({ seatsAvailable: 10 })
      const booking = Booking.create({
        userId,
        eventId,
        tickets: 3,
        ticketPricePaise: 49950,
        bookedAt: FIXED_NOW,
      })

      const saved = await bookingRepository.createWithSeatReservation(booking)

      expect(saved.id).toBeTypeOf('number')
      expect(saved.tickets).toBe(3)
      expect(saved.totalPricePaise).toBe(149850)
      expect(await seatsOf(eventId)).toBe(7)
    })

    it('throws InsufficientSeats, leaves seats unchanged, and saves no booking when tickets exceed seats', async () => {
      const { bookingRepository, insertUser, insertEvent, seatsOf } =
        await createContext()
      const userId = await insertUser()
      const eventId = await insertEvent({ seatsAvailable: 2 })
      const booking = Booking.create({
        userId,
        eventId,
        tickets: 3,
        ticketPricePaise: 49950,
        bookedAt: FIXED_NOW,
      })

      await expect(
        bookingRepository.createWithSeatReservation(booking),
      ).rejects.toThrow(InsufficientSeats)

      expect(await seatsOf(eventId)).toBe(2)
      expect(await bookingRepository.existsForEvent(eventId)).toBe(false)
    })
  })
}
