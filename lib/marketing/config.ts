/**
 * Marketing homepage switches.
 *
 * SHOW_CLUB_LOGOS: the "trusted by" strip uses made-up sample clubs.
 * Set to false to hide it (e.g. until real customers agree to be shown). Replace
 * SAMPLE_CLUBS in components/marketing/ClubLogoStrip.tsx with their logos.
 */
export const SHOW_CLUB_LOGOS = true

/**
 * Giving back callout on the marketing homepage.
 *
 * DONATION_PERCENT: share of subscription fees given to the charity. Percent only, never a dollar amount.
 * DONATION_CHARITY: placeholder name; change once the charity is confirmed.
 * SHOW_DONATION_CALLOUT: set false to hide the callout.
 * SHOW_GOAL_PROGRESS: optional subtle line toward a club-count goal. Off by default.
 */
export const SHOW_DONATION_CALLOUT = true
export const DONATION_PERCENT = 3
export const DONATION_CHARITY = 'PSA scholarship fund'
export const SHOW_GOAL_PROGRESS = false
export const GOAL_CLUBS = 100
export const GOAL_CLUBS_JOINED = 0
