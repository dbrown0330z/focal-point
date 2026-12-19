// Made-up sample clubs for the homepage. Not real organisations.
// Shown only when SHOW_CLUB_LOGOS is true in lib/marketing/config.ts.
const SAMPLE_CLUBS = [
  { name: 'Riverbend', sub: 'Camera Club',        color: '#E26A3E', shape: 'circle' },
  { name: 'Northshore', sub: 'Photo Society',     color: '#3F7FB8', shape: 'square' },
  { name: 'Magnolia', sub: 'Imaging Club',        color: '#C9436F', shape: 'diamond' },
  { name: 'Cedar Lens', sub: 'Collective',        color: '#3FA889', shape: 'triangle' },
  { name: 'Twilight', sub: 'Salon Group',         color: '#7A4DAA', shape: 'circle' },
  { name: 'Old Mill', sub: 'Camera Club',         color: '#806749', shape: 'square' },
] as const

function Mark({ shape, color }: { shape: string; color: string }) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      {shape === 'circle'   && <circle cx="16" cy="16" r="13" fill="none" stroke={color} strokeWidth="4" />}
      {shape === 'square'   && <rect x="4" y="4" width="24" height="24" rx="5" fill={color} />}
      {shape === 'diamond'  && <rect x="7" y="7" width="18" height="18" transform="rotate(45 16 16)" fill={color} />}
      {shape === 'triangle' && <path d="M16 4 28 27H4z" fill={color} />}
    </svg>
  )
}

export function ClubLogoStrip() {
  return (
    <section style={{ paddingBottom: 56 }}>
      <div className="mkt-wrap">
        <p style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', textAlign: 'center', marginBottom: 20 }}>
          Camera clubs run on Focal Point
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '24px 44px' }}>
          {SAMPLE_CLUBS.map(c => (
            <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ink-soft)' }}>
              <Mark shape={c.shape} color={c.color} />
              <div style={{ lineHeight: 1.1 }}>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 20, fontWeight: 600 }}>{c.name}</div>
                <div style={{ fontSize: 14 }}>{c.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
