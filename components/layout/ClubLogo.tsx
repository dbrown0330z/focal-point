import { parseLogoUrl } from '@/lib/club/logo'

/** Club logo, fitted to a fixed-height box. Wide logos get more width; square ones stay square.
 *  Opaque logos sit on a bordered chip; dark transparent logos get a light chip in dark mode. */
export function ClubLogo({ url, name, height = 36, maxWidth = 160 }: { url: string; name: string; height?: number; maxWidth?: number }) {
  const { width, height: h, kind } = parseLogoUrl(url)
  const w = Math.min(maxWidth, Math.round(height * (width / h)))
  const cls = kind === 'o' ? 'club-logo-chip' : kind === 'd' ? 'club-logo-chip-dark' : ''
  return (
    <span className={cls} style={{ display: 'inline-flex', flexShrink: 0, padding: kind === 't' ? 0 : 3, borderRadius: 6 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={name} style={{ height, width: w, objectFit: 'contain', display: 'block' }} />
    </span>
  )
}
