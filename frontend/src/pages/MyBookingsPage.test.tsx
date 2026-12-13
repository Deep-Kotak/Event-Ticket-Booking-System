import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as bookingsApi from '../api/bookings-api'
import { AuthProvider } from '../auth/AuthContext'
import { MyBookingsPage } from './MyBookingsPage'

vi.mock('../api/bookings-api', () => ({
  bookTickets: vi.fn(),
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}))

function storeSession() {
  localStorage.setItem(
    'etb.session',
    JSON.stringify({
      token: 'user-jwt',
      user: { id: 1, name: 'Demo', email: 'demo@example.com', role: 'USER' },
    }),
  )
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    storeSession()
  })

  it('lists bookings and updates status to CANCELLED when cancelled', async () => {
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValueOnce([
      {
        id: 11,
        eventId: 5,
        tickets: 2,
        totalPricePaise: 100000,
        status: 'CONFIRMED',
        bookedAt: '2026-12-13T10:00:00.000Z',
        event: {
          code: 'EVT-5',
          name: 'Symphony Live',
          startsAt: '2099-01-20T13:30:00.000Z',
        },
      },
    ])
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValueOnce({
      id: 11,
      userId: 1,
      eventId: 5,
      tickets: 2,
      totalPricePaise: 100000,
      status: 'CANCELLED',
      bookedAt: '2026-12-13T10:00:00.000Z',
    })

    render(
      <AuthProvider>
        <MyBookingsPage />
      </AuthProvider>,
    )

    expect(await screen.findByText('Symphony Live')).toBeTruthy()
    expect(screen.getByText('CONFIRMED')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith('user-jwt', 11)
      expect(screen.getByText('CANCELLED')).toBeTruthy()
    })
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
  })
})
