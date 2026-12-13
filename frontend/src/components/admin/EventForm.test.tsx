import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/client'
import { EventForm } from './EventForm'

describe('EventForm', () => {
  it('submits a new event with ticketPricePaise and UTC startsAt', async () => {
    const onSubmit = vi.fn().mockResolvedValueOnce(undefined)
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Code'), {
      target: { value: 'CONF-2027' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Tech Summit' },
    })
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Convention Center' },
    })
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'CONFERENCE' },
    })
    fireEvent.change(screen.getByLabelText('Start (IST)'), {
      target: { value: '2027-01-20T19:00' },
    })
    fireEvent.change(screen.getByLabelText('Price (₹)'), {
      target: { value: '499.50' },
    })
    fireEvent.change(screen.getByLabelText('Seats'), {
      target: { value: '150' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        code: 'CONF-2027',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'CONFERENCE',
        startsAt: '2027-01-20T13:30:00.000Z',
        ticketPricePaise: 49950,
        seatsAvailable: 150,
      })
    })
  })

  it('shows DUPLICATE_EVENT_CODE ApiError as a form error', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError(409, 'DUPLICATE_EVENT_CODE', 'Event code already exists'),
      )
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Code'), {
      target: { value: 'CONF-2027' },
    })
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Tech Summit' },
    })
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Convention Center' },
    })
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'CONFERENCE' },
    })
    fireEvent.change(screen.getByLabelText('Start (IST)'), {
      target: { value: '2027-01-20T19:00' },
    })
    fireEvent.change(screen.getByLabelText('Price (₹)'), {
      target: { value: '499.50' },
    })
    fireEvent.change(screen.getByLabelText('Seats'), {
      target: { value: '150' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Event code already exists')
  })
})
