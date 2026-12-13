import { formatDateTimeIst } from '../../lib/date-time'
import { formatPaise } from '../../lib/money'
import type { MyBookingDto } from '../../types/api'
import { Button } from '../ui/Button'

type BookingCardProps = {
  booking: MyBookingDto
  now: Date
  onCancel: (id: number) => void
}

export function BookingCard({ booking, now, onCancel }: BookingCardProps) {
  const hasStarted =
    new Date(booking.event.startsAt).getTime() <= now.getTime()
  const canCancel = booking.status === 'CONFIRMED' && !hasStarted

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {booking.event.code}
          </p>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              booking.status === 'CONFIRMED'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {booking.status}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-slate-900">
          {booking.event.name}
        </h2>
        <p className="text-sm text-slate-600">
          Event: {formatDateTimeIst(booking.event.startsAt)}
        </p>
        <p className="text-sm text-slate-600">
          {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
          {formatPaise(booking.totalPricePaise)}
        </p>
        <p className="text-xs text-slate-500">
          Booked at: {formatDateTimeIst(booking.bookedAt)}
        </p>
      </div>

      {canCancel && (
        <div>
          <Button variant="secondary" onClick={() => onCancel(booking.id)}>
            Cancel
          </Button>
        </div>
      )}
    </article>
  )
}
