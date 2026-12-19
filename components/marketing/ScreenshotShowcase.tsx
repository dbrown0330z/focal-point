import Image from 'next/image'
import { SCREENSHOTS } from '@/lib/marketing/screenshots'

export function ScreenshotShowcase() {
  const dev = process.env.NODE_ENV !== 'production'
  const slots = SCREENSHOTS.filter(s => s.ready || dev)
  if (!slots.length) return null
  return (
    <section style={{ paddingBottom: 72 }}>
      <div className="mkt-wrap">
        <h2 style={{ fontFamily: 'var(--serif)', fontSize: 32, textAlign: 'center', margin: '0 0 28px' }}>See it in action</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          {slots.map(s => (
            <figure key={s.file} style={{ margin: 0 }}>
              {s.ready ? (
                <Image src={`/marketing/screenshots/${s.file}`} alt={s.alt} width={s.width} height={s.height}
                  style={{ width: '100%', height: 'auto', borderRadius: 12, border: '1px solid var(--rule)' }} />
              ) : (
                <div style={{ aspectRatio: `${s.width} / ${s.height}`, border: '2px dashed var(--rule)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 16, color: 'var(--muted)', fontSize: 14 }}>
                  Dev only: add {s.file}<br />then set ready: true
                </div>
              )}
              <figcaption style={{ marginTop: 10, fontSize: 15, color: 'var(--ink-soft)', textAlign: 'center' }}>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
