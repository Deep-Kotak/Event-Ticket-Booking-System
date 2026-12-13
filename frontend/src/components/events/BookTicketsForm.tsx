import { useState, type FormEvent } from 'react'
import { bookTickets } from '../../api/bookings-api'
import { ApiError } from '../../api/client'
import type { EventDto } from '../../types/api'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/ErrorMessage'
import { TextField } from '../ui/TextField'

type BookTicketsFormProps = {
  event: EventDto
  token: string
  onBooked: (tickets: number) => void
  onCancel: () => void
}

function parseValidTicketCount(value: string, maxSeats: number): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null
  }
  const parsed = Number(value.trim())
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maxSeats) {
    return null
  }
  return parsed
}

export function BookTicketsForm({
  event,
  token,
  onBooked,
  onCancel,
}: BookTicketsFormProps) {
  const [ticketsInput, setTicketsInput] = useState('1')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const validTickets = parseValidTicketCount(ticketsInput, event.seatsAvailable)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (validTickets === null) {
      return
    }
    setError(null)
    setSubmitting(true)

    try {
      await bookTickets(token, event.id, validTickets)
      onBooked(validTickets)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Something went wrong')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 space-y-3 border-t border-slate-200 pt-4"
    >
      <ErrorMessage message={error} />
      <TextField
        label="Tickets"
        type="number"
        min={1}
        max={event.seatsAvailable}
        step={1}
        value={ticketsInput}
        onChange={(e) => setTicketsInput(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={validTickets === null || submitting}>
          {submitting ? 'Booking...' : 'Confirm'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
