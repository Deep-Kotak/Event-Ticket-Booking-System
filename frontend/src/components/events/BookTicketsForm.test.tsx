import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as bookingsApi from '../../api/bookings-api'
import type { EventDto } from '../../types/api'
import { BookTicketsForm } from './BookTicketsForm'

vi.mock('../../api/bookings-api', () => ({
  bookTickets: vi.fn(),
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}))

const sampleEvent: EventDto = {
  id: 42,
  code: 'EVT-42',
  name: 'Jazz Night',
  venue: 'Main Hall',
  category: 'CONCERT',
  startsAt: '2027-01-20T13:30:00.000Z',
  ticketPricePaise: 50000,
  seatsAvailable: 4,
}

describe('BookTicketsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each(['0', '5', '1.5', ''])(
    'disables Confirm when ticket count is "%s" (outside 1..seatsAvailable)',
    (value) => {
      render(
        <BookTicketsForm
          event={sampleEvent}
          token="jwt-token"
          onBooked={vi.fn()}
          onCancel={vi.fn()}
        />,
      )

      fireEvent.change(screen.getByLabelText('Tickets'), {
        target: { value },
      })

      const confirmButton = screen.getByRole('button', {
        name: 'Confirm',
      }) as HTMLButtonElement
      expect(confirmButton.disabled).toBe(true)
    },
  )

  it('calls bookTickets with the chosen count and invokes onBooked on confirm', async () => {
    vi.mocked(bookingsApi.bookTickets).mockResolvedValueOnce({
      id: 100,
      userId: 1,
      eventId: 42,
      tickets: 3,
      totalPricePaise: 150000,
      status: 'CONFIRMED',
      bookedAt: '2027-01-19T10:00:00.000Z',
    })
    const onBooked = vi.fn()
    render(
      <BookTicketsForm
        event={sampleEvent}
        token="jwt-token"
        onBooked={onBooked}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Tickets'), {
      target: { value: '3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(bookingsApi.bookTickets).toHaveBeenCalledWith('jwt-token', 42, 3)
      expect(onBooked).toHaveBeenCalledWith(3)
    })
  })
})
