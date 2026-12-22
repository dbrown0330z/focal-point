'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'

export type Slide = {
  src:     string
  title:   string
  maker:   string
  camera?: string
  lens?:   string
}

// Royalty-free sample photos (not member generated), shown when an admin picks "Use generic images"
const SAMPLE_TITLES = [
  'Crowd in Motion', 'Long-tailed Tits', 'Venice Canal', 'Fresh Snow',
  'Waiting for the Train', 'Lighthouse at Sunset', 'Monstera Leaf', 'Fly on a Stump',
]
// The maker line tells members these are not from their club.
const SAMPLE_SLIDES: Slide[] = SAMPLE_TITLES.map((title, i) => ({
  src: `/hero/image-${i + 1}.jpg`, title, maker: 'Sample photo',
}))

const INTERVAL_MS      = 7000  // time between advances
const FADE_MS          = 1100  // cross-fade duration
const CREDITS_DELAY_MS = 200   // wait after image settles before credits appear
const CREDITS_FADE_MS  = 700   // credits fade-in duration
const MAX_LOAD_WAIT_MS = 3000  // start fade even if image hasn't loaded yet

// ─── Slide layer ──────────────────────────────────────────────────────────────

function SlideLayer({
  slide,
  priority = false,
  creditsVisible,
  onSharpLoad,
}: {
  slide:          Slide
  priority?:      boolean
  creditsVisible: boolean
  onSharpLoad?:   () => void
}) {
  return (
    <>
      {/* Blurred fill — covers letterbox gaps */}
      <Image
        src={slide.src}
        alt=""
        aria-hidden
        fill
        className="object-cover hero-blur-bg"
        priority={priority}
        sizes="(max-width: 1152px) 100vw, 1152px"
        style={{ transform: 'scale(1.15)', filter: 'blur(28px) brightness(0.35)' }}
      />
      {/* Sharp image — never cropped */}
      <Image
        src={slide.src}
        alt={slide.title}
        fill
        className="object-contain"
        priority={priority}
        sizes="(max-width: 1152px) 100vw, 1152px"
        onLoad={onSharpLoad}
      />
      {/* Gradient for credit legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.60) 0%, transparent 50%)' }}
      />

      {/* ── Credits — second animation, fades in after image settles ── */}
      <div
        className="absolute bottom-0 right-0 p-4 sm:p-5 text-right"
        style={{
          textShadow: '0 1px 3px rgba(0,0,0,0.95), 0 2px 10px rgba(0,0,0,0.75)',
          opacity:    creditsVisible ? 1 : 0,
          transform:  creditsVisible ? 'translateY(0)' : 'translateY(10px)',
          transition: creditsVisible
            ? `opacity ${CREDITS_FADE_MS}ms ease, transform ${CREDITS_FADE_MS}ms ease`
            : 'none',
        }}
      >
        <p style={{ fontFamily: 'var(--font-lora, Georgia, serif)', fontSize: 18, fontWeight: 400, color: 'rgba(255,255,255,0.97)', lineHeight: 1.3 }}>
          {slide.title}
        </p>
        {slide.maker && (
          <p style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.90)', marginTop: 3, lineHeight: 1.4 }}>
            {slide.maker}
          </p>
        )}
        {slide.camera && (
          <p style={{ fontSize: 11, fontWeight: 400, color: 'rgba(255,255,255,0.60)', marginTop: 2, lineHeight: 1.4 }}>
            {slide.camera}
          </p>
        )}
        {slide.lens && (
          <p style={{ fontSize: 11, fontWeight: 400, color: 'rgba(255,255,255,0.60)', lineHeight: 1.4 }}>
            {slide.lens}
          </p>
        )}
      </div>
    </>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

// clubName prop kept for API compatibility
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function HeroSlideshow({ clubName, slides: propSlides, sample = false }: { clubName: string; slides?: Slide[]; sample?: boolean }) {
  // No club gallery images and no sample request → show the placeholder
  if (!sample && (!propSlides || propSlides.length === 0)) return <HeroPlaceholder />
  return <HeroSlides slides={sample ? SAMPLE_SLIDES : propSlides!} />
}

export function HeroPlaceholder() {
  return (
    <div
      className="relative w-full overflow-hidden rounded-lg flex flex-col items-center justify-center text-center gap-3 px-6"
      style={{ aspectRatio: '21/8', minHeight: 220, maxHeight: 480, background: 'var(--surface-1)', border: '1px solid var(--border-subtle)' }}
    >
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="var(--text-hint)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 360 }}>
        Image galleries will be shown here once competitions begin.
      </p>
    </div>
  )
}

function HeroSlides({ slides: activeSlides }: { slides: Slide[] }) {
  const [activeIdx,      setActiveIdx]      = useState(0)
  const [incomingIdx,    setIncomingIdx]    = useState<number | null>(null)
  const [isFading,       setIsFading]       = useState(false)
  const [creditsVisible, setCreditsVisible] = useState(false)

  const activeIdxRef    = useRef(0)
  // Guard so onLoad and the fallback timeout don't both kick off a fade
  const fadeStartedRef  = useRef(false)
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Fade credits in after each slide settles (including the first)
  useEffect(() => {
    setCreditsVisible(false)
    const t = setTimeout(() => setCreditsVisible(true), CREDITS_DELAY_MS)
    return () => clearTimeout(t)
  }, [activeIdx])

  // Preload the next two slides so they're warm in cache
  useEffect(() => {
    for (let i = 1; i <= 2; i++) {
      const idx = (activeIdx + i) % activeSlides.length
      const img = new window.Image()
      img.src = activeSlides[idx].src
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx])

  // Execute the crossfade for `next`. Called by either onSharpLoad or
  // the fallback timeout — the guard ensures it only runs once per advance.
  const startFade = useCallback((next: number) => {
    if (fadeStartedRef.current) return
    fadeStartedRef.current = true

    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current)
      fallbackTimerRef.current = null
    }

    // Two rAFs ensure incoming renders at opacity 0 before the transition begins
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setIsFading(true))
    )

    setTimeout(() => {
      activeIdxRef.current = next
      setActiveIdx(next)
      setIncomingIdx(null)
      setIsFading(false)
    }, FADE_MS)
  }, [])

  // Auto-advance timer — mounts the incoming slide and waits for it to load
  useEffect(() => {
    const timer = setInterval(() => {
      const next = (activeIdxRef.current + 1) % activeSlides.length

      // Reset fade guard for this advance cycle
      fadeStartedRef.current = false

      setIncomingIdx(next)
      setCreditsVisible(false)

      // Safety fallback: if the image hasn't fired onLoad within MAX_LOAD_WAIT_MS,
      // start the fade anyway so the slideshow never stalls
      fallbackTimerRef.current = setTimeout(() => startFade(next), MAX_LOAD_WAIT_MS)
    }, INTERVAL_MS)

    return () => {
      clearInterval(timer)
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, startFade])

  const activeSlide   = activeSlides[activeIdx]
  const incomingSlide = incomingIdx !== null ? activeSlides[incomingIdx] : null

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg"
      style={{ aspectRatio: '21/8', minHeight: 220, maxHeight: 480 }}
    >
      {/* Active (outgoing) slide — fades to 0 during transition */}
      {activeSlide && (
        <div
          className="absolute inset-0"
          style={{
            opacity:    isFading ? 0 : 1,
            transition: isFading ? `opacity ${FADE_MS}ms ease-in-out` : 'none',
          }}
        >
          <SlideLayer slide={activeSlide} priority creditsVisible={creditsVisible} />
        </div>
      )}

      {/* Incoming slide — rendered at opacity 0, fades in only once its image
          has loaded (onSharpLoad → startFade). Drift from right on entry. */}
      {incomingSlide && (
        <div
          className="absolute inset-0"
          style={{
            opacity:    isFading ? 1 : 0,
            transform:  isFading ? 'translateX(0)' : 'translateX(28px)',
            transition: isFading
              ? `opacity ${FADE_MS}ms ease-in-out, transform ${FADE_MS}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`
              : 'none',
          }}
        >
          <SlideLayer
            slide={incomingSlide}
            creditsVisible={false}
            onSharpLoad={() => startFade(incomingIdx!)}
          />
        </div>
      )}
    </div>
  )
}
