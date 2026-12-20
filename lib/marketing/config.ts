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
 * DONATION_PERCENT: share of subscription fees given to charity. Percent only, never a dollar amount.
 * CHARITIES: the two nonprofits a club can pick at signup. `logo` is a path under /public
 *   (add the file once permission is granted).
 * SHOW_DONATION_CALLOUT: set false to hide the callout.
 * SHOW_CHARITY_LOGOS: show charity logos in the callout. Keep false until both
 *   charities have given permission and the logo files exist.
 */
export const SHOW_DONATION_CALLOUT = true
export const SHOW_CHARITY_LOGOS = false
export const DONATION_PERCENT = 3
export const CHARITIES = [
  { id: '100-cameras', name: '100 Cameras', url: 'https://www.100cameras.org/mission', logo: '/marketing/charities/100-cameras.png' },
  { id: 'nature-photography-foundation', name: 'Nature Photography Foundation', url: 'https://www.naturephotographyfoundation.org', logo: '/marketing/charities/nature-photography-foundation.png' },
] as const
