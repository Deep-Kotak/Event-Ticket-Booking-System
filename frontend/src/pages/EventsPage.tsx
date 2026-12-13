import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import {
  listEvents,
  searchEvents,
  type EventSearchFilters,
} from '../api/events-api'
import { useAuth } from '../auth/AuthContext'
import { EventCard } from '../components/events/EventCard'
import { EventFilters } from '../components/events/EventFilters'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import type { EventDto } from '../types/api'

export function EventsPage() {
  const { token } = useAuth()

  const [events, setEvents] = useState<EventDto[]>([])
  const [activeFilters, setActiveFilters] =
    useState<EventSearchFilters | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)

  const loadEvents = useCallback(
    async (filters: EventSearchFilters | null) => {
      if (!token) {
        return
      }
      setLoading(true)
      setError(null)
      try {
        const result = filters
          ? await searchEvents(token, filters)
          : await listEvents(token)
        setEvents(result)
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message)
        } else {
          setError('Could not load events')
        }
      } finally {
        setLoading(false)
      }
    },
    [token],
  )

  useEffect(() => {
    void loadEvents(null)
  }, [loadEvents])

  function handleSearch(filters: EventSearchFilters) {
    setConfirmation(null)
    setActiveFilters(filters)
    void loadEvents(filters)
  }

  function handleReset() {
    setConfirmation(null)
    setActiveFilters(null)
    void loadEvents(null)
  }

  function handleBooked(tickets: number) {
    setConfirmation(
      `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`,
    )
    void loadEvents(activeFilters)
  }

  const now = new Date()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Upcoming Events
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse and search upcoming events to book tickets.
        </p>
      </div>

      <EventFilters onSearch={handleSearch} onReset={handleReset} />

      {confirmation && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {confirmation}
        </div>
      )}

      <ErrorMessage message={error} />

      {loading && <p className="text-sm text-slate-600">Loading events...</p>}

      {!loading && !error && events.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No upcoming events match
        </p>
      )}

      {!loading && events.length > 0 && token && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              now={now}
              token={token}
              onBooked={handleBooked}
            />
          ))}
        </div>
      )}
    </div>
  )
}
