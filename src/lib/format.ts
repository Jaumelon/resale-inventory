const euro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
})

/** Formats a number as euros, or `null` when there is nothing to show. */
export function formatMoney(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  return euro.format(value)
}

/**
 * Turns a typed string into a number, or `null` when blank.
 *
 * Accepts a comma as the decimal separator, because that is what a Spanish
 * keyboard produces and `Number('12,50')` would otherwise be `NaN`.
 */
export function parseAmount(value: string): number | null {
  const normalised = value.trim().replace(',', '.')
  if (normalised === '') return null
  const parsed = Number(normalised)
  return Number.isFinite(parsed) ? parsed : null
}

/** Trimmed string, or `null` when effectively empty. */
export function blankToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

/** Today as `YYYY-MM-DD`, in the user's own timezone rather than UTC. */
export function todayIso(): string {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
