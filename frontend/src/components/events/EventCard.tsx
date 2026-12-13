import { useState } from 'react'
import { formatDateTimeIst } from '../../lib/date-time'
import { formatPaise } from '../../lib/money'
import type { EventDto } from '../../types/api'
import { Button } from '../ui/Button'
import { BookTicketsForm } from './BookTicketsForm'

type EventCardProps = {
  event: EventDto
  now: Date
  token: string
  onBooked: (tickets: number) => void
}

function getAvailabilityText(event: EventDto, hasStarted: boolean): string {
  if (hasStarted) {
    return 'Started'
  }
  if (event.seatsAvailable === 0) {
    return 'Sold out'
  }
  return `${event.seatsAvailable} seats left`
}

export function EventCard({ event, now, token, onBooked }: EventCardProps) {
  const [isBooking, setIsBooking] = useState(false)

  const hasStarted = new Date(event.startsAt).getTime() <= now.getTime()
  const isSoldOut = event.seatsAvailable === 0
  const isBookDisabled = hasStarted || isSoldOut
  const statusText = getAvailabilityText(event, hasStarted)

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              {event.code}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              {event.name}
            </h2>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            {event.category}
          </span>
        </div>

        <dl className="mt-4 space-y-1.5 text-sm text-slate-600">
          <div>
            <dt className="sr-only">Venue</dt>
            <dd>{event.venue}</dd>
          </div>
          <div>
            <dt className="sr-only">Starts at</dt>
            <dd>{formatDateTimeIst(event.startsAt)}</dd>
          </div>
          <div className="flex items-center justify-between pt-2">
            <dd className="text-base font-semibold text-slate-900">
              {formatPaise(event.ticketPricePaise)}
            </dd>
            <dd
              className={`text-sm font-medium ${
                isBookDisabled ? 'text-slate-500' : 'text-emerald-700'
              }`}
            >
              {statusText}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4">
        {!isBooking && (
          <Button
            onClick={() => setIsBooking(true)}
            disabled={isBookDisabled}
            className="w-full"
          >
            Book
          </Button>
        )}

        {isBooking && (
          <BookTicketsForm
            event={event}
            token={token}
            onBooked={(tickets) => {
              setIsBooking(false)
              onBooked(tickets)
            }}
            onCancel={() => setIsBooking(false)}
          />
        )}
      </div>
    </article>
  )
}
