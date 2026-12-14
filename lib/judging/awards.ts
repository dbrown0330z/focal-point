import type { AwardTier } from '@/types/competition'

// Fallback used by the judge portal when an awards-only competition has no awards configured.
export const DEFAULT_AWARD_TIERS: AwardTier[] = [
  { id: 'default-first',  label: '1st place',        fixedCount: 1 },
  { id: 'default-second', label: '2nd place',        fixedCount: 1 },
  { id: 'default-third',  label: '3rd place',        fixedCount: 1 },
  { id: 'default-hm',     label: 'Honorable mention', fixedCount: 3 },
]

/** Awards a judge may hand out per category for this tier (at least 1). */
export function awardLimit(tier: AwardTier): number {
  return Math.max(1, tier.fixedCount ?? 1)
}

export function resolveAwardTiers(configured: AwardTier[] | null | undefined): AwardTier[] {
  return configured && configured.length > 0 ? configured : DEFAULT_AWARD_TIERS
}
