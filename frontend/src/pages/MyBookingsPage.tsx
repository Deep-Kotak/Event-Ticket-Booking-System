import { useEffect, useState } from 'react'
import { cancelBooking, getMyBookings } from '../api/bookings-api'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { BookingCard } from '../components/bookings/BookingCard'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import type { MyBookingDto } from '../types/api'

export function MyBookingsPage() {
  const { token } = useAuth()

  const [bookings, setBookings] = useState<MyBookingDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      return
    }
    let active = true

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const result = await getMyBookings(token!)
        if (active) {
          setBookings(result)
        }
      } catch (err) {
        if (!active) {
          return
        }
        if (err instanceof ApiError) {
          setError(err.message)
        } else {
          setError('Could not load bookings')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [token])

  async function handleCancel(bookingId: number) {
    if (!token) {
      return
    }
    setError(null)
    try {
      const updated = await cancelBooking(token, bookingId)
      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: updated.status }
            : booking,
        ),
      )
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Could not cancel booking')
      }
    }
  }

  const now = new Date()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          View your bookings and cancel upcoming confirmed reservations.
        </p>
      </div>

      <ErrorMessage message={error} />

      {loading && <p className="text-sm text-slate-600">Loading bookings...</p>}

      {!loading && !error && bookings.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No bookings yet
        </p>
      )}

      {!loading && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              now={now}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  )
}
