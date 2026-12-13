import { describe, expect, it } from 'vitest'
import type { BookingRepository } from '../../../src/application/booking-repository.js'
import { Booking } from '../../../src/domain/booking.js'
import {
  BookingAlreadyCancelled,
  InsufficientSeats,
} from '../../../src/domain/errors.js'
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

    it('finds a booking by id and returns null when missing', async () => {
      const { bookingRepository, insertUser, insertEvent } =
        await createContext()
      const userId = await insertUser()
      const eventId = await insertEvent()
      const saved = await bookingRepository.createWithSeatReservation(
        Booking.create({
          userId,
          eventId,
          tickets: 2,
          ticketPricePaise: 49950,
          bookedAt: FIXED_NOW,
        }),
      )

      expect(await bookingRepository.findById(saved.id!)).toEqual(saved)
      expect(await bookingRepository.findById(99999)).toBeNull()
    })

    it('findForUser returns only that user bookings newest first with event summary', async () => {
      const { bookingRepository, insertUser, insertEvent } =
        await createContext()
      const user1 = await insertUser()
      const user2 = await insertUser()
      const eventId = await insertEvent({
        code: 'CONC-1',
        name: 'New Year Concert',
      })
      const earlier = await bookingRepository.createWithSeatReservation(
        Booking.create({
          userId: user1,
          eventId,
          tickets: 1,
          ticketPricePaise: 49950,
          bookedAt: FIXED_NOW,
        }),
      )
      const laterTime = new Date(FIXED_NOW.getTime() + 1000)
      const newer = await bookingRepository.createWithSeatReservation(
        Booking.create({
          userId: user1,
          eventId,
          tickets: 2,
          ticketPricePaise: 49950,
          bookedAt: laterTime,
        }),
      )
      await bookingRepository.createWithSeatReservation(
        Booking.create({
          userId: user2,
          eventId,
          tickets: 1,
          ticketPricePaise: 49950,
          bookedAt: laterTime,
        }),
      )

      const results = await bookingRepository.findForUser(user1)

      expect(results.map((item) => item.booking)).toEqual([newer, earlier])
      expect(results[0].event.code).toBe('CONC-1')
      expect(results[0].event.name).toBe('New Year Concert')
      expect(results[0].event.startsAt).toBeInstanceOf(Date)
    })

    it('cancelAndReleaseSeats marks CANCELLED and restores seats', async () => {
      const { bookingRepository, insertUser, insertEvent, seatsOf } =
        await createContext()
      const userId = await insertUser()
      const eventId = await insertEvent({ seatsAvailable: 10 })
      const saved = await bookingRepository.createWithSeatReservation(
        Booking.create({
          userId,
          eventId,
          tickets: 3,
          ticketPricePaise: 49950,
          bookedAt: FIXED_NOW,
        }),
      )
      const cancelled = saved.cancel(
        userId,
        new Date(FIXED_NOW.getTime() + 7 * 86_400_000),
        FIXED_NOW,
      )

      const result = await bookingRepository.cancelAndReleaseSeats(cancelled)

      expect(result.status).toBe('CANCELLED')
      expect(await seatsOf(eventId)).toBe(10)
    })

    it('a second cancelAndReleaseSeats throws BookingAlreadyCancelled and restores seats once', async () => {
      const { bookingRepository, insertUser, insertEvent, seatsOf } =
        await createContext()
      const userId = await insertUser()
      const eventId = await insertEvent({ seatsAvailable: 10 })
      const saved = await bookingRepository.createWithSeatReservation(
        Booking.create({
          userId,
          eventId,
          tickets: 3,
          ticketPricePaise: 49950,
          bookedAt: FIXED_NOW,
        }),
      )
      const cancelled = saved.cancel(
        userId,
        new Date(FIXED_NOW.getTime() + 7 * 86_400_000),
        FIXED_NOW,
      )
      await bookingRepository.cancelAndReleaseSeats(cancelled)

      await expect(
        bookingRepository.cancelAndReleaseSeats(cancelled),
      ).rejects.toThrow(BookingAlreadyCancelled)

      expect(await seatsOf(eventId)).toBe(10)
    })
  })
}
