import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { EventDto } from '../../types/api'
import { EventCard } from './EventCard'

const fixedNow = new Date('2027-01-20T12:00:00.000Z')

function buildEvent(overrides: Partial<EventDto> = {}): EventDto {
  return {
    id: 1,
    code: 'EVT-101',
    name: 'Indie Night',
    venue: 'Blue Frog',
    category: 'CONCERT',
    startsAt: '2027-01-20T13:30:00.000Z',
    ticketPricePaise: 50000,
    seatsAvailable: 10,
    ...overrides,
  }
}

describe('EventCard', () => {
  it.each([
    {
      label: 'sold out',
      overrides: { seatsAvailable: 0 },
      expectedDisabled: true,
    },
    {
      label: 'already started',
      overrides: { startsAt: '2027-01-20T11:00:00.000Z' },
      expectedDisabled: true,
    },
    {
      label: 'upcoming with seats',
      overrides: { seatsAvailable: 5, startsAt: '2027-01-20T13:30:00.000Z' },
      expectedDisabled: false,
    },
  ])(
    'sets Book button disabled=$expectedDisabled when $label',
    ({ overrides, expectedDisabled }) => {
      const event = buildEvent(overrides)

      render(
        <EventCard
          event={event}
          now={fixedNow}
          token="jwt-token"
          onBooked={vi.fn()}
        />,
      )

      const bookButton = screen.getByRole('button', {
        name: 'Book',
      }) as HTMLButtonElement
      expect(bookButton.disabled).toBe(expectedDisabled)
    },
  )
})
