import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { MyBookingDto } from '../../types/api'
import { BookingCard } from './BookingCard'

const fixedNow = new Date('2027-01-20T12:00:00.000Z')

function buildBooking(
  overrides: Partial<MyBookingDto> = {},
  eventOverrides: Partial<MyBookingDto['event']> = {},
): MyBookingDto {
  return {
    id: 1,
    eventId: 10,
    tickets: 2,
    totalPricePaise: 100000,
    status: 'CONFIRMED',
    bookedAt: '2027-01-19T10:00:00.000Z',
    event: {
      code: 'EVT-10',
      name: 'Indie Night',
      startsAt: '2027-01-20T13:30:00.000Z',
      ...eventOverrides,
    },
    ...overrides,
  }
}

describe('BookingCard', () => {
  it.each([
    {
      label: 'confirmed upcoming booking',
      booking: buildBooking(
        { status: 'CONFIRMED' },
        { startsAt: '2027-01-20T13:30:00.000Z' },
      ),
      shouldShowCancel: true,
    },
    {
      label: 'cancelled booking',
      booking: buildBooking(
        { status: 'CANCELLED' },
        { startsAt: '2027-01-20T13:30:00.000Z' },
      ),
      shouldShowCancel: false,
    },
    {
      label: 'started event booking',
      booking: buildBooking(
        { status: 'CONFIRMED' },
        { startsAt: '2027-01-20T11:00:00.000Z' },
      ),
      shouldShowCancel: false,
    },
  ])(
    'shows Cancel=$shouldShowCancel for $label',
    ({ booking, shouldShowCancel }) => {
      render(
        <BookingCard booking={booking} now={fixedNow} onCancel={vi.fn()} />,
      )

      const cancelButton = screen.queryByRole('button', { name: 'Cancel' })
      expect(cancelButton !== null).toBe(shouldShowCancel)
    },
  )
})
