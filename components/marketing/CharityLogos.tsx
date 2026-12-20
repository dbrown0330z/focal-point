import { CHARITIES } from '@/lib/marketing/config'

/** Charity logos as linked tiles. Each file has its own background, so each sits on a rounded tile. */
export function CharityLogos({ height = 72 }: { height?: number }) {
  return (
    <div style={{ display: 'flex', gap: 20, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
      {CHARITIES.map(c => (
        <a
          key={c.id}
          href={c.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={c.name}
          style={{
            display: 'block', borderRadius: 12, overflow: 'hidden', lineHeight: 0,
            border: '1.5px solid var(--rule)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.logo} alt={c.name} style={{ height, width: 'auto', display: 'block' }} />
        </a>
      ))}
    </div>
  )
}
