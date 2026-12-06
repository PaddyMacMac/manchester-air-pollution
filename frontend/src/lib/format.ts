/** Formatting helpers. Times are shown in UK time, where the sensors are. */

export const UK_TIME_ZONE = 'Europe/London'

const dateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: UK_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const timeOnly = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TIME_ZONE, hour: '2-digit', minute: '2-digit' })
const dateOnly = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric' })
const dayMonth = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TIME_ZONE, day: 'numeric', month: 'short' })
const yearOnly = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TIME_ZONE, year: 'numeric' })
const isoDate = new Intl.DateTimeFormat('en-CA', { timeZone: UK_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })
const DAY_MS = 86_400_000

export function formatDateTime(value: string | number | null | undefined): string {
  return value == null ? '—' : dateTime.format(new Date(value))
}

export function formatTime(value: string | number): string {
  return timeOnly.format(new Date(value))
}

/** "3 Nov", in UK time, kept on one line (a no-break space between day and month). */
export function formatDayMonth(value: string | number): string {
  return dayMonth.format(new Date(value)).replace(' ', '\u00a0')
}

export function formatYear(value: string | number): string {
  return yearOnly.format(new Date(value))
}

/** Calendar days from the first instant's UK date to the last's, both counted: 3 Nov to 2 Dec is 30. */
export function calendarDays(first: string | number, last: string | number): number {
  const day = (value: string | number) => Date.parse(`${isoDate.format(new Date(value))}T00:00:00Z`) / DAY_MS
  return day(last) - day(first) + 1
}

export function formatDate(value: string | number | null | undefined): string {
  return value == null ? '—' : dateOnly.format(new Date(value))
}

/** Axis tick for a time axis: clock time within a day, day and month across days. */
export function formatTick(value: number, spanMs: number): string {
  return spanMs <= 36 * 3_600_000 ? timeOnly.format(new Date(value)) : dayMonth.format(new Date(value))
}

export function formatNumber(value: number | null | undefined, maximumFractionDigits = 1): string {
  if (value == null || Number.isNaN(value)) {
    return '—'
  }
  return value.toLocaleString('en-GB', { maximumFractionDigits, minimumFractionDigits: 0 })
}

/** Decimal places each variable is recorded with in the AQMesh and VivaCity export. */
const DECIMALS: Readonly<Record<string, number>> = { CO: 2, BATTERY: 2, VEHICLE_COUNT: 0, SIGNAL: 0 }

export function decimalsFor(metricCode: string): number {
  return DECIMALS[metricCode] ?? 1
}

/** A number with exactly this many decimals: 42 → "42.0". */
export function formatFixed(value: number | null | undefined, decimals: number): string {
  if (value == null || Number.isNaN(value)) {
    return '—'
  }
  return value.toLocaleString('en-GB', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

/** A value with its unit and fixed decimals: "42.0 µg/m³", "148 vehicles", "85.0%". */
export function formatMeasure(value: number | null | undefined, unit: string, decimals = 1): string {
  const number = formatFixed(value, decimals)
  if (number === '—') {
    return number
  }
  return unit === '%' ? `${number}%` : `${number} ${unit}`
}

/** "urban_roadside" → "Urban roadside". */
export function humanise(code: string): string {
  const words = code.replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** "Mancunian Way / Chester Road" → "Mancunian Way"; "Regent Road, Salford" → "Regent Road". */
export function shortLocation(name: string): string {
  return name.split(/\s*[/,]\s*/)[0] ?? name
}

/** ISO instant → value for a datetime-local input, in UK time. */
export function toUkInputValue(iso: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: UK_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

/** datetime-local value read as UK wall-clock time → ISO instant. */
export function fromUkInputValue(value: string): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
  if (!match) {
    return undefined
  }
  const [, year, month, day, hour, minute] = match.map(Number)
  const asUtc = Date.UTC(year, month - 1, day, hour, minute)
  return new Date(asUtc - ukOffsetMinutes(asUtc) * 60_000).toISOString()
}

function ukOffsetMinutes(instant: number): number {
  const name = new Intl.DateTimeFormat('en-GB', { timeZone: UK_TIME_ZONE, timeZoneName: 'shortOffset' })
    .formatToParts(new Date(instant))
    .find((part) => part.type === 'timeZoneName')?.value
  const match = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name ?? '')
  if (!match) {
    return 0
  }
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0)
  return match[1] === '-' ? -minutes : minutes
}
