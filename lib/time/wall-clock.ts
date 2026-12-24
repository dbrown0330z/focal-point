/**
 * Competition dates are stored as WALL-CLOCK times in the club's time zone, written into timestamptz
 * columns as if they were UTC ("2026-12-24T00:00:00" means midnight at the club, not midnight UTC).
 * Every screen already reads them that way (slice(0, 10) is the club date).
 *
 * So whenever you compare one of those columns with "now", compare with the CLUB'S wall clock,
 * not with Date.now(). Use these helpers for that.
 */

/** A Date whose UTC fields equal the wall clock in `tz` right now (or in the viewer's own zone when `tz` is omitted, for client code). */
export function wallClockNow(tz?: string): Date {
  const real = new Date()
  if (!tz) return new Date(real.getTime() - real.getTimezoneOffset() * 60_000)
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(real).map(x => [x.type, x.value]),
  ) as Record<string, string>
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second))
}

/** Same as wallClockNow, as an ISO string, for comparing against stored columns or filtering in queries. */
export function wallClockNowIso(tz?: string): string {
  return wallClockNow(tz).toISOString()
}
