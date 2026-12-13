import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import {
  addSeats,
  createEvent,
  deleteEvent,
  listEvents,
  updateEvent,
} from '../api/events-api'
import { useAuth } from '../auth/AuthContext'
import { AddSeatsForm } from '../components/admin/AddSeatsForm'
import { EventForm } from '../components/admin/EventForm'
import { Button } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { formatDateTimeIst } from '../lib/date-time'
import { formatPaise } from '../lib/money'
import type { EventDto, EventInput } from '../types/api'

export function AdminEventsPage() {
  const { token } = useAuth()

  const [events, setEvents] = useState<EventDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [editingEventId, setEditingEventId] = useState<number | null>(null)
  const [addingSeatsEventId, setAddingSeatsEventId] = useState<number | null>(
    null,
  )
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  const loadEvents = useCallback(async () => {
    if (!token) {
      return
    }
    setLoading(true)
    setError(null)
    try {
      const result = await listEvents(token)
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
  }, [token])

  useEffect(() => {
    void loadEvents()
  }, [loadEvents])

  async function handleCreate(input: EventInput) {
    if (!token) {
      return
    }
    await createEvent(token, input)
    setIsCreating(false)
    await loadEvents()
  }

  async function handleUpdate(id: number, input: EventInput) {
    if (!token) {
      return
    }
    await updateEvent(token, id, input)
    setEditingEventId(null)
    await loadEvents()
  }

  async function handleAddSeats(id: number, seats: number) {
    if (!token) {
      return
    }
    await addSeats(token, id, seats)
    setAddingSeatsEventId(null)
    await loadEvents()
  }

  async function handleDelete(id: number) {
    if (!token) {
      return
    }
    setError(null)
    try {
      await deleteEvent(token, id)
      setConfirmDeleteId(null)
      await loadEvents()
    } catch (err) {
      setConfirmDeleteId(null)
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Could not delete event')
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Admin Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, update, add seats to, or delete upcoming events.
          </p>
        </div>
        {!isCreating && (
          <Button
            onClick={() => {
              setIsCreating(true)
              setEditingEventId(null)
              setAddingSeatsEventId(null)
            }}
          >
            New event
          </Button>
        )}
      </div>

      <ErrorMessage message={error} />

      {isCreating && (
        <EventForm
          onSubmit={handleCreate}
          onCancel={() => setIsCreating(false)}
        />
      )}

      {loading && <p className="text-sm text-slate-600">Loading events...</p>}

      {!loading && events.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No upcoming events
        </p>
      )}

      {!loading && events.length > 0 && (
        <div className="space-y-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                      {event.code}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                      {event.category}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {event.name}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {event.venue} · {formatDateTimeIst(event.startsAt)}
                  </p>
                  <p className="text-sm text-slate-700">
                    {formatPaise(event.ticketPricePaise)} ·{' '}
                    {event.seatsAvailable} seats available
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditingEventId(
                        editingEventId === event.id ? null : event.id,
                      )
                      setAddingSeatsEventId(null)
                      setConfirmDeleteId(null)
                      setIsCreating(false)
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setAddingSeatsEventId(
                        addingSeatsEventId === event.id ? null : event.id,
                      )
                      setEditingEventId(null)
                      setConfirmDeleteId(null)
                      setIsCreating(false)
                    }}
                  >
                    Add seats
                  </Button>
                  {confirmDeleteId === event.id ? (
                    <>
                      <Button
                        variant="primary"
                        onClick={() => handleDelete(event.id)}
                      >
                        Confirm delete
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => setConfirmDeleteId(event.id)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </div>

              {editingEventId === event.id && (
                <div className="mt-4">
                  <EventForm
                    initial={event}
                    onSubmit={(input) => handleUpdate(event.id, input)}
                    onCancel={() => setEditingEventId(null)}
                  />
                </div>
              )}

              {addingSeatsEventId === event.id && (
                <AddSeatsForm
                  onSubmit={(seats) => handleAddSeats(event.id, seats)}
                  onCancel={() => setAddingSeatsEventId(null)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
