import { useId, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { istInputToUtcIso, utcIsoToIstInput } from '../../lib/date-time'
import { rupeesToPaise } from '../../lib/money'
import type { Category, EventDto, EventInput } from '../../types/api'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/ErrorMessage'
import { TextField } from '../ui/TextField'

type EventFormProps = {
  initial?: EventDto
  onSubmit: (input: EventInput) => Promise<void>
  onCancel: () => void
}

type FieldName =
  | 'code'
  | 'name'
  | 'venue'
  | 'category'
  | 'start'
  | 'price'
  | 'seats'

type FieldErrors = Partial<Record<FieldName, string>>

const CATEGORIES: Category[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']

const API_FIELD_MAP: Record<string, FieldName> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'start',
  ticketPricePaise: 'price',
  seatsAvailable: 'seats',
}

function paiseToRupeesInput(paise: number): string {
  const whole = Math.floor(paise / 100)
  const remainder = paise % 100
  return `${whole}.${String(remainder).padStart(2, '0')}`
}

export function EventForm({ initial, onSubmit, onCancel }: EventFormProps) {
  const categoryId = useId()

  const [code, setCode] = useState(initial?.code ?? '')
  const [name, setName] = useState(initial?.name ?? '')
  const [venue, setVenue] = useState(initial?.venue ?? '')
  const [category, setCategory] = useState<Category>(
    initial?.category ?? 'CONCERT',
  )
  const [start, setStart] = useState(
    initial ? utcIsoToIstInput(initial.startsAt) : '',
  )
  const [price, setPrice] = useState(
    initial ? paiseToRupeesInput(initial.ticketPricePaise) : '',
  )
  const [seats, setSeats] = useState(
    initial ? String(initial.seatsAvailable) : '',
  )
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nextErrors: FieldErrors = {}

    const parsedPaise = rupeesToPaise(price)
    if (parsedPaise === null) {
      nextErrors.price = 'Enter a valid non-negative price (up to 2 decimals)'
    }

    if (!start.trim()) {
      nextErrors.start = 'Start date and time is required'
    }

    if (!/^\d+$/.test(seats.trim())) {
      nextErrors.seats = 'Enter a valid whole number of seats'
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    let startsAt: string
    try {
      startsAt = istInputToUtcIso(start.trim())
    } catch {
      setFieldErrors({ start: 'Enter a valid IST date and time' })
      return
    }

    setFieldErrors({})
    setFormError(null)
    setSubmitting(true)

    try {
      await onSubmit({
        code: code.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        startsAt,
        ticketPricePaise: parsedPaise!,
        seatsAvailable: Number(seats.trim()),
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'VALIDATION_ERROR' && err.details.length > 0) {
          const apiErrors: FieldErrors = {}
          for (const detail of err.details) {
            const mapped = API_FIELD_MAP[detail.field]
            if (mapped) {
              apiErrors[mapped] = detail.message
            }
          }
          setFieldErrors(apiErrors)
        } else {
          setFormError(err.message)
        }
      } else {
        setFormError('Something went wrong')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <ErrorMessage message={formError} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Code"
          type="text"
          value={code}
          error={fieldErrors.code}
          onChange={(e) => setCode(e.target.value)}
        />
        <TextField
          label="Name"
          type="text"
          value={name}
          error={fieldErrors.name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="Venue"
          type="text"
          value={venue}
          error={fieldErrors.venue}
          onChange={(e) => setVenue(e.target.value)}
        />
        <div className="space-y-1.5">
          <label
            htmlFor={categoryId}
            className="block text-sm font-medium text-slate-700"
          >
            Category
          </label>
          <select
            id={categoryId}
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <TextField
          label="Start (IST)"
          type="datetime-local"
          value={start}
          error={fieldErrors.start}
          onChange={(e) => setStart(e.target.value)}
        />
        <TextField
          label="Price (₹)"
          type="text"
          inputMode="decimal"
          value={price}
          error={fieldErrors.price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <TextField
          label="Seats"
          type="number"
          min={0}
          step={1}
          value={seats}
          error={fieldErrors.seats}
          onChange={(e) => setSeats(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting
            ? 'Saving...'
            : initial
              ? 'Save changes'
              : 'Create event'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
