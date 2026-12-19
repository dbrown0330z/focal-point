import type { Metadata } from 'next'

// Browser-tab and home-screen icons for each Focal Point surface.
// Source files live in brand/favicons (see brand/BRAND.md); copies are served from public/.
//
//   Full-colour aperture → marketing site, judge portal, member & club sites
//   Black & white       → club admin (incl. setup wizard) and Focal Point (business) admin

export const COLOR_ICONS: Metadata['icons'] = {
  icon: [
    { url: '/favicon.ico', sizes: 'any' },
    { url: '/favicon.svg', type: 'image/svg+xml' },
    { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
  ],
  apple: '/apple-touch-icon.png',
}

export const ADMIN_ICONS: Metadata['icons'] = {
  icon: [
    { url: '/favicon-admin.ico', sizes: 'any' },
    { url: '/favicon-admin.svg', type: 'image/svg+xml' },
    { url: '/icon-admin-192.png', type: 'image/png', sizes: '192x192' },
  ],
  apple: '/apple-touch-icon-admin.png',
}
