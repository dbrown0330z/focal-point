'use client'

// Shared helpers for the judge awards screens: keyboard control and a thumbnail filmstrip
// for the full-size image viewer. Plain inline styles (judge portal rule: no MUI).

import { useEffect, useRef, useState } from 'react'

/** Left/right arrows move between images, Escape closes the viewer. Ignored while typing in a field. */
export function useViewerKeys({ onPrev, onNext, onClose }: { onPrev: () => void; onNext: () => void; onClose: () => void }) {
  const ref = useRef({ onPrev, onNext, onClose })
  ref.current = { onPrev, onNext, onClose }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
        if (e.key === 'Escape') { ref.current.onClose() }
        return
      }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); ref.current.onPrev() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); ref.current.onNext() }
      else if (e.key === 'Escape') { e.preventDefault(); ref.current.onClose() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export type FilmstripItem = { id: string; thumbUrl: string; title: string; badge?: string | null }

/** Row of small thumbnails; images that already have an award carry a gold badge. */
export function Filmstrip({ items, currentIndex, onPick }: {
  items: FilmstripItem[]; currentIndex: number; onPick: (index: number) => void
}) {
  const currentRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [currentIndex])

  return (
    <div role="listbox" aria-label="All images" style={{
      display: 'flex', gap: 8, overflowX: 'auto', padding: '8px 16px', background: 'rgba(0,0,0,0.55)', flexShrink: 0,
    }}>
      {items.map((it, i) => {
        const current = i === currentIndex
        return (
          <button
            key={it.id}
            ref={current ? currentRef : undefined}
            role="option"
            aria-selected={current}
            aria-label={`${it.title}${it.badge ? `, ${it.badge}` : ''}`}
            onClick={() => onPick(i)}
            style={{
              position: 'relative', flexShrink: 0, padding: 0, cursor: 'pointer', borderRadius: 6, overflow: 'hidden',
              width: 84, height: 60, background: '#222',
              border: it.badge ? '2px solid var(--spot-gold)' : '2px solid transparent',
              outline: current ? '2px solid #fff' : 'none', outlineOffset: 1,
              opacity: current ? 1 : 0.8,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.thumbUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {it.badge && (
              <span style={{
                position: 'absolute', left: 2, bottom: 2, right: 2, fontSize: 10, fontWeight: 700, lineHeight: 1.3,
                padding: '1px 4px', borderRadius: 4, background: 'var(--spot-gold)', color: '#fff',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center',
              }}>{it.badge}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** True when the viewport is at least `px` wide (false on first render, so the server and client agree). */
export function useMinWidth(px: number): boolean {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`)
    const update = () => setMatches(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [px])
  return matches
}
