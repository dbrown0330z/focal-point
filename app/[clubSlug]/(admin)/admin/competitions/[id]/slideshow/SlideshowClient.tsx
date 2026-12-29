'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Checkbox, FormControlLabel, FormGroup, Typography, Box, Stack } from '@mui/material'
import { saveSlideshowDefaults } from './actions'
import type { Slide, SlideshowSettings } from '@/lib/slideshow'

const OPTIONS: { key: keyof SlideshowSettings; label: string }[] = [
  { key: 'title',    label: 'Image title' },
  { key: 'maker',    label: "Maker's name" },
  { key: 'score',    label: 'Score' },
  { key: 'award',    label: 'Award / placing' },
  { key: 'category', label: 'Category (with a heading slide before each category)' },
]

export function SlideshowClient({ title, backHref, slides, defaults }: {
  title: string; backHref: string; slides: Slide[]; defaults: SlideshowSettings
}) {
  const [settings, setSettings] = useState<SlideshowSettings>(defaults)
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  const visible = slides.filter(s => s.kind === 'image' || settings.category)
  const last = visible.length - 1

  const next = useCallback(() => setIndex(i => Math.min(i + 1, last)), [last])
  const prev = useCallback(() => setIndex(i => Math.max(i - 1, 0)), [])

  const start = async () => {
    setIndex(0); setStarted(true)
    try { await rootRef.current?.requestFullscreen?.() } catch { /* fullscreen is optional */ }
  }
  const stop = useCallback(() => {
    setStarted(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [])

  useEffect(() => {
    if (!started) return
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next() }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev() }
      else if (e.key === 'Home') setIndex(0)
      else if (e.key === 'End') setIndex(last)
      else if (e.key === 'Escape') stop()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, next, prev, stop, last])

  // Load the next two images ahead of time so flipping is instant
  useEffect(() => {
    if (!started) return
    for (const s of visible.slice(index + 1, index + 3)) if (s.kind === 'image') { const i = new Image(); i.src = s.url }
  }, [started, index, visible])

  async function saveDefaults() {
    const r = await saveSlideshowDefaults(settings)
    setSaveMsg(r.error ?? 'Saved as your club default.')
  }

  const slide = visible[index]

  return (
    <div ref={rootRef} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: started ? '#000' : 'var(--surface-0, #F7F8FA)', overflow: 'auto' }}>
      {!started ? (
        <Box sx={{ maxWidth: 560, mx: 'auto', py: 8, px: 3 }}>
          <Typography variant="h4" component="h1" sx={{ mb: 1 }}>Results slideshow</Typography>
          <Typography sx={{ mb: 3, color: 'text.secondary' }}>
            {title}: {visible.filter(s => s.kind === 'image').length} images in the same order as the results spreadsheet.
            Click Start and the images fill the screen. Use the arrow keys, space bar or a presentation clicker to move, and Esc to stop.
          </Typography>
          <Typography variant="h6" sx={{ mb: 1 }}>Show under each image</Typography>
          <FormGroup sx={{ mb: 2 }}>
            {OPTIONS.map(o => (
              <FormControlLabel key={o.key} label={o.label}
                control={<Checkbox checked={settings[o.key]} onChange={e => { setSettings(s => ({ ...s, [o.key]: e.target.checked })); setSaveMsg(null) }} />} />
            ))}
          </FormGroup>
          <Stack direction="row" spacing={1.5} sx={{ mb: 1, flexWrap: 'wrap', rowGap: 1 }}>
            <Button variant="contained" onClick={start} disabled={visible.length === 0}>Start slideshow</Button>
            <Button variant="outlined" color="secondary" onClick={saveDefaults}>Save as club default</Button>
            <Button variant="outlined" color="secondary" href={backHref}>Back</Button>
          </Stack>
          {saveMsg && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{saveMsg}</Typography>}
          {visible.length === 0 && <Typography sx={{ mt: 2 }}>There are no entries to show yet.</Typography>}
        </Box>
      ) : slide && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: '#000', cursor: 'none' }}
          onClick={e => { const x = e.clientX / window.innerWidth; if (x < 0.25) prev(); else next() }}>
          {slide.kind === 'category' ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: 'var(--font-lora), Georgia, serif', fontSize: 'clamp(40px, 7vw, 110px)' }}>
              {slide.category}
            </div>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={slide.url} alt={slide.title} style={{ flex: 1, minHeight: 0, width: '100%', objectFit: 'contain' }} />
              {(settings.title || settings.maker || settings.score || settings.award || settings.category) && (
                <div style={{ padding: '14px 28px 18px', color: '#fff', textAlign: 'center', fontSize: 'clamp(18px, 2vw, 30px)', lineHeight: 1.35 }}>
                  {(settings.title || settings.award) && (
                    <div style={{ fontFamily: 'var(--font-lora), Georgia, serif', fontWeight: 600 }}>
                      {settings.award && slide.award && <span style={{ marginRight: settings.title ? 14 : 0, color: '#E8C25B' }}>{slide.award}</span>}
                      {settings.title && slide.title}
                    </div>
                  )}
                  {(settings.maker || settings.score || settings.category) && (
                    <div style={{ opacity: 0.8, fontSize: '0.8em' }}>
                      {[settings.maker && slide.maker, settings.category && slide.category,
                        settings.score && slide.score !== null ? `Score ${slide.score}` : null].filter(Boolean).join('  ·  ')}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
