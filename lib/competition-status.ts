import { wallClockNow } from '@/lib/time/wall-clock'

/**
 * Display-only status. The stored status stays 'open' once a competition is
 * published; this derives "scheduled" when submissions have not opened yet.
 * Dates are club wall-clock times (see lib/time/wall-clock.ts); pass the club's `tz` on the server.
 */
export function isScheduled(status: string, opensAt: string | null | undefined, tz?: string): boolean {
  return status === 'open' && !!opensAt && new Date(opensAt).getTime() > wallClockNow(tz).getTime()
}

export function displayStatus(status: string, opensAt: string | null | undefined, tz?: string): string {
  return isScheduled(status, opensAt, tz) ? 'scheduled' : status
}
