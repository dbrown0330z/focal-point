import Image from 'next/image'
import type { ReactNode } from 'react'
import { SCREENSHOTS, type ScreenshotKey } from '@/lib/marketing/screenshots'

/** Shows the real screenshot for `slot` when it is ready, otherwise the drawn mock-up. */
export function ScreenshotOr({ slot, children }: { slot: ScreenshotKey; children: ReactNode }) {
  const s = SCREENSHOTS[slot]
  if (!s.ready) return <>{children}</>
  return (
    <div className="mkt-mock">
      <div className="mkt-mock-chrome">
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E26A3E' }} />
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E8B14A' }} />
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3FA889' }} />
        <span style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', marginLeft: 8 }}>{s.title}</span>
      </div>
      <Image src={`/marketing/screenshots/${s.file}`} alt={s.alt} width={s.width} height={s.height}
        style={{ display: 'block', width: '100%', height: 'auto' }} />
    </div>
  )
}
