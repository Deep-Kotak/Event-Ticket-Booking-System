import { useId, useState, type FormEvent } from 'react'
import type { EventSearchFilters } from '../../api/events-api'
import { istDayEndUtcIso, istDayStartUtcIso } from '../../lib/date-time'
import { rupeesToPaise } from '../../lib/money'
import type { Category } from '../../types/api'
import { Button } from '../ui/Button'
import { TextField } from '../ui/TextField'

type EventFiltersProps = {
  onSearch: (filters: EventSearchFilters) => void
  onReset: () => void
}

const CATEGORIES: Category[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']

export function EventFilters({ onSearch, onReset }: EventFiltersProps) {
  const categoryId = useId()

  const [name, setName] = useState('')
  const [venue, setVenue] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minPriceError, setMinPriceError] = useState<string | undefined>()
  const [maxPriceError, setMaxPriceError] = useState<string | undefined>()

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    let nextMinError: string | undefined
    let nextMaxError: string | undefined
    let minPricePaise: number | undefined
    let maxPricePaise: number | undefined

    if (minPrice.trim() !== '') {
      const parsed = rupeesToPaise(minPrice)
      if (parsed === null) {
        nextMinError = 'Enter a valid non-negative amount'
      } else {
        minPricePaise = parsed
      }
    }

    if (maxPrice.trim() !== '') {
      const parsed = rupeesToPaise(maxPrice)
      if (parsed === null) {
        nextMaxError = 'Enter a valid non-negative amount'
      } else {
        maxPricePaise = parsed
      }
    }

    setMinPriceError(nextMinError)
    setMaxPriceError(nextMaxError)

    if (nextMinError || nextMaxError) {
      return
    }

    const filters: EventSearchFilters = {}
    if (name.trim()) {
      filters.name = name.trim()
    }
    if (venue.trim()) {
      filters.venue = venue.trim()
    }
    if (category) {
      filters.category = category
    }
    if (fromDate) {
      filters.startsFrom = istDayStartUtcIso(fromDate)
    }
    if (toDate) {
      filters.startsTo = istDayEndUtcIso(toDate)
    }
    if (minPricePaise !== undefined) {
      filters.minPricePaise = minPricePaise
    }
    if (maxPricePaise !== undefined) {
      filters.maxPricePaise = maxPricePaise
    }

    onSearch(filters)
  }

  function handleReset() {
    setName('')
    setVenue('')
    setCategory('')
    setFromDate('')
    setToDate('')
    setMinPrice('')
    setMaxPrice('')
    setMinPriceError(undefined)
    setMaxPriceError(undefined)
    onReset()
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField
          label="Name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="Venue"
          type="text"
          value={venue}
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
            onChange={(e) => setCategory(e.target.value as Category | '')}
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <TextField
          label="From date"
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <TextField
          label="To date"
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
        <TextField
          label="Min price (₹)"
          type="text"
          inputMode="decimal"
          value={minPrice}
          error={minPriceError}
          onChange={(e) => setMinPrice(e.target.value)}
        />
        <TextField
          label="Max price (₹)"
          type="text"
          inputMode="decimal"
          value={maxPrice}
          error={maxPriceError}
          onChange={(e) => setMaxPrice(e.target.value)}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit">Search</Button>
        <Button variant="secondary" onClick={handleReset}>
          Reset
        </Button>
      </div>
    </form>
  )
}
