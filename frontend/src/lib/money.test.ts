import { describe, expect, it } from 'vitest'
import { formatPaise, rupeesToPaise } from './money'

describe('money', () => {
  it('formats paise as INR rupees', () => {
    const paise = 49950

    const formatted = formatPaise(paise)

    expect(formatted).toBe('₹499.50')
  })

  it.each([
    { input: '499.50', expected: 49950 },
    { input: '499', expected: 49900 },
    { input: '0.05', expected: 5 },
  ])('converts rupee string "$input" to $expected paise', ({ input, expected }) => {
    const result = rupeesToPaise(input)

    expect(result).toBe(expected)
  })

  it.each(['abc', '-1', '1.234', ''])(
    'returns null for invalid rupee input "%s"',
    (input) => {
      const result = rupeesToPaise(input)

      expect(result).toBeNull()
    },
  )
})
