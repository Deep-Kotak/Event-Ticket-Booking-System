const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const RUPEE_PATTERN = /^\d+(?:\.\d{1,2})?$/

export function formatPaise(paise: number): string {
  return inrFormatter.format(paise / 100)
}

export function rupeesToPaise(input: string): number | null {
  const trimmed = input.trim()
  if (!RUPEE_PATTERN.test(trimmed)) {
    return null
  }

  const [whole, fraction = ''] = trimmed.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}
