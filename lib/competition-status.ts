/**
 * Display-only status. The stored status stays 'open' once a competition is
 * published; this derives "scheduled" when submissions have not opened yet.
 */
export function isScheduled(status: string, opensAt: string | null | undefined): boolean {
  return status === 'open' && !!opensAt && new Date(opensAt).getTime() > Date.now()
}

export function displayStatus(status: string, opensAt: string | null | undefined): string {
  return isScheduled(status, opensAt) ? 'scheduled' : status
}
