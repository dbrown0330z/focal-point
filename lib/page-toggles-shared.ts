/**
 * Site/Pages on-off switches (client-safe part).
 *
 * Core pages are always on (Homepage, My images, My galleries, Competitions → Current).
 * Everything listed here is optional and stored in club_settings.page_visibility
 * as `<key>_enabled` (missing = on).
 */
export const TOGGLEABLE_PAGES = [
  'calendar', 'competitions', 'comp_results', 'comp_standings',
  'member_directory', 'about', 'resources', 'galleries', 'join',
] as const

export type ToggleablePage = typeof TOGGLEABLE_PAGES[number]
export type PageToggles    = Record<ToggleablePage, boolean>

export function parsePageToggles(raw: unknown): PageToggles {
  const vis = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return Object.fromEntries(
    TOGGLEABLE_PAGES.map(k => [k, vis[`${k}_enabled`] !== false]),
  ) as PageToggles
}

