import Image from 'next/image'

// Sample clubs for the homepage (example logos, not customers).
// Shown only when SHOW_CLUB_LOGOS is true in lib/marketing/config.ts.
// Each entry has a location and an optional href; set href to link the logo to the club's site.
// To change one, replace its file in public/marketing/clubs/ (192px tall).
const SAMPLE_CLUBS = [
  { file: 'arundel',         name: 'Arundel Camera Club',         location: 'Arundel, UK', href: '', w: 191 },
  { file: 'lens-collective', name: 'Lens Collective',             location: 'Austin, TX', href: '', w: 214 },
  { file: 'menomonee-falls', name: 'Menomonee Falls Camera Club', location: 'Menomonee Falls, WI', href: '', w: 187 },
  { file: 'sunrise',         name: 'Sunrise Photography Club',    location: 'Sunrise, FL', href: '', w: 246 },
  { file: 'omaha',           name: 'Omaha Camera Club',           location: 'Omaha, NE', href: '', w: 201 },
  { file: 'portland',        name: 'Portland Camera Club',        location: 'Portland, OR', href: '', w: 189 },
] as const

export function ClubLogoStrip() {
  return (
    <section style={{ paddingBottom: 56 }}>
      <div className="mkt-wrap">
        <p style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', textAlign: 'center', marginBottom: 20 }}>
          Camera clubs run on Focal Point
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start', gap: '32px 56px' }}>
          {SAMPLE_CLUBS.map(c => {
            const inner = (
              <>
                <Image
                  src={`/marketing/clubs/${c.file}.png`}
                  alt={c.name}
                  width={c.w}
                  height={192}
                  style={{ height: 88, width: 'auto', borderRadius: 8 }}
                />
                <span style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', marginTop: 8 }}>
                  {c.location}
                </span>
              </>
            )
            const box = { display: 'flex', flexDirection: 'column', alignItems: 'center', textDecoration: 'none' } as const
            return c.href
              ? <a key={c.file} href={c.href} target="_blank" rel="noopener noreferrer" style={box}>{inner}</a>
              : <div key={c.file} style={box}>{inner}</div>
          })}
        </div>
      </div>
    </section>
  )
}
