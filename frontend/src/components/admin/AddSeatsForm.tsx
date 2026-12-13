import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/ErrorMessage'
import { TextField } from '../ui/TextField'

type AddSeatsFormProps = {
  onSubmit: (seats: number) => Promise<void>
  onCancel: () => void
}

export function AddSeatsForm({ onSubmit, onCancel }: AddSeatsFormProps) {
  const [seatsInput, setSeatsInput] = useState('10')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!/^\d+$/.test(seatsInput.trim()) || Number(seatsInput.trim()) < 1) {
      setError('Enter a positive whole number of seats')
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      await onSubmit(Number(seatsInput.trim()))
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Could not add seats')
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
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-48">
          <TextField
            label="Seats to add"
            type="number"
            min={1}
            step={1}
            value={seatsInput}
            onChange={(e) => setSeatsInput(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
