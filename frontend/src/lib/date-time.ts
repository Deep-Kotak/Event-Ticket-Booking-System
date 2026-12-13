export const APP_TIME_ZONE = 'Asia/Kolkata'

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: APP_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

export function formatDateTimeIst(iso: string): string {
  const parts = istFormatter.formatToParts(new Date(iso))
  const byType = new Map(parts.map((part) => [part.type, part.value]))

  const day = byType.get('day') ?? ''
  const month = byType.get('month') ?? ''
  const year = byType.get('year') ?? ''
  const hour = byType.get('hour') ?? ''
  const minute = byType.get('minute') ?? ''
  const dayPeriod = (byType.get('dayPeriod') ?? '').toUpperCase()

  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod} IST`
}

export function istInputToUtcIso(istInput: string): string {
  return new Date(`${istInput}+05:30`).toISOString()
}

export function istDayStartUtcIso(date: string): string {
  return new Date(`${date}T00:00:00.000+05:30`).toISOString()
}

const IST_OFFSET_MS = 330 * 60 * 1000

export function istDayEndUtcIso(date: string): string {
  return new Date(`${date}T23:59:59.999+05:30`).toISOString()
}

export function utcIsoToIstInput(iso: string): string {
  const istShifted = new Date(new Date(iso).getTime() + IST_OFFSET_MS)
  return istShifted.toISOString().slice(0, 16)
}
