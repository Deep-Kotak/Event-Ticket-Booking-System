import { describe, expect, it } from 'vitest'
import {
  formatDateTimeIst,
  istDayEndUtcIso,
  istDayStartUtcIso,
  istInputToUtcIso,
  utcIsoToIstInput,
} from './date-time'

describe('date-time', () => {
  it('formats a UTC ISO timestamp in IST', () => {
    const utcIso = '2027-01-20T13:30:00.000Z'

    const formatted = formatDateTimeIst(utcIso)

    expect(formatted).toBe('20 Jan 2027, 7:00 PM IST')
  })

  it('converts an IST datetime-local input to a UTC ISO string', () => {
    const istInput = '2027-01-20T19:00'

    const utcIso = istInputToUtcIso(istInput)

    expect(utcIso).toBe('2027-01-20T13:30:00.000Z')
  })

  it.each([
    {
      date: '2027-01-20',
      expectedStart: '2027-01-19T18:30:00.000Z',
      expectedEnd: '2027-01-20T18:29:59.999Z',
    },
    {
      date: '2027-03-01',
      expectedStart: '2027-02-28T18:30:00.000Z',
      expectedEnd: '2027-03-01T18:29:59.999Z',
    },
  ])(
    'converts IST day start and end for $date to UTC bounds',
    ({ date, expectedStart, expectedEnd }) => {
      const start = istDayStartUtcIso(date)
      const end = istDayEndUtcIso(date)

      expect(start).toBe(expectedStart)
      expect(end).toBe(expectedEnd)
    },
  )

  it('converts a UTC ISO timestamp to an IST datetime-local input value', () => {
    const utcIso = '2027-01-20T13:30:00.000Z'

    const istInput = utcIsoToIstInput(utcIso)

    expect(istInput).toBe('2027-01-20T19:00')
  })
})
