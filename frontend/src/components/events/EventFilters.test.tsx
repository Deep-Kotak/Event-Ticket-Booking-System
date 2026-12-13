import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EventFilters } from './EventFilters'

describe('EventFilters', () => {
  it('submitting sends chosen filters with IST day boundaries and prices in paise', () => {
    const onSearch = vi.fn()
    render(<EventFilters onSearch={onSearch} onReset={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Jazz' },
    })
    fireEvent.change(screen.getByLabelText('Venue'), {
      target: { value: 'Blue Frog' },
    })
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'CONCERT' },
    })
    fireEvent.change(screen.getByLabelText('From date'), {
      target: { value: '2027-01-20' },
    })
    fireEvent.change(screen.getByLabelText('To date'), {
      target: { value: '2027-01-22' },
    })
    fireEvent.change(screen.getByLabelText('Min price (₹)'), {
      target: { value: '250.50' },
    })
    fireEvent.change(screen.getByLabelText('Max price (₹)'), {
      target: { value: '1000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenCalledWith({
      name: 'Jazz',
      venue: 'Blue Frog',
      category: 'CONCERT',
      startsFrom: '2027-01-19T18:30:00.000Z',
      startsTo: '2027-01-22T18:29:59.999Z',
      minPricePaise: 25050,
      maxPricePaise: 100000,
    })
  })
})
