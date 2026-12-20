import Image from 'next/image'

// Sample clubs for the homepage (example logos, not customers).
// Shown only when SHOW_CLUB_LOGOS is true in lib/marketing/config.ts.
// To change one, replace its file in public/marketing/clubs/ (192px tall).
const SAMPLE_CLUBS = [
  { file: 'arundel',         name: 'Arundel Camera Club',         w: 191 },
  { file: 'lens-collective', name: 'Lens Collective',             w: 214 },
  { file: 'menomonee-falls', name: 'Menomonee Falls Camera Club', w: 187 },
  { file: 'sunrise',         name: 'Sunrise Photography Club',    w: 246 },
  { file: 'omaha',           name: 'Omaha Camera Club',           w: 201 },
  { file: 'portland',        name: 'Portland Camera Club',        w: 189 },
] as const

export function ClubLogoStrip() {
  return (
    <section style={{ paddingBottom: 56 }}>
      <div className="mkt-wrap">
        <p style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', textAlign: 'center', marginBottom: 20 }}>
          Camera clubs run on Focal Point
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '20px 32px' }}>
          {SAMPLE_CLUBS.map(c => (
            <Image
              key={c.file}
              src={`/marketing/clubs/${c.file}.png`}
              alt={c.name}
              width={c.w}
              height={192}
              style={{ height: 88, width: 'auto', borderRadius: 8 }}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
