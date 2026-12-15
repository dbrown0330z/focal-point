'use client'

// Awards-only judging board. Plain inline styles, no MUI (judge portal rule).
// Pure UI: the parent owns persistence via onAssign, so the admin preview can reuse it with no writes.

import { useMemo, useState } from 'react'
import type { AwardTier } from '@/types/competition'
import { awardLimit } from '@/lib/judging/awards'
import { Filmstrip, useMinWidth, useViewerKeys } from './viewer-shared'

export type BoardSubmission = {
  id:          string
  entryNumber: number
  imageTitle:  string
  thumbUrl:    string
  fullUrl:     string
  memberName:  string | null
}

export default function AwardsOnlyBoard({
  submissions,
  awardTypes,
  awards,
  onAssign,
  readOnly = false,
}: {
  submissions: BoardSubmission[]
  awardTypes:  AwardTier[]
  awards:      Record<string, string | null>
  onAssign:    (submissionId: string, awardId: string | null) => Promise<{ error?: string } | void> | void
  readOnly?:   boolean
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [error,  setError]  = useState<string | null>(null)

  const usedCount = useMemo(() => {
    const m: Record<string, number> = {}
    for (const id of Object.values(awards)) if (id) m[id] = (m[id] ?? 0) + 1
    return m
  }, [awards])

  const tierById   = useMemo(() => new Map(awardTypes.map((t, i) => [t.id, { tier: t, order: i }])), [awardTypes])
  const totalSlots = awardTypes.reduce((n, t) => n + awardLimit(t), 0)
  const totalUsed  = Object.values(usedCount).reduce((a, b) => a + b, 0)

  const wide = useMinWidth(960)
  const openIdx = openId ? submissions.findIndex(s => s.id === openId) : -1
  const open    = openIdx >= 0 ? submissions[openIdx] : null

  useViewerKeys({
    onPrev:  () => { if (open && openIdx > 0) setOpenId(submissions[openIdx - 1].id) },
    onNext:  () => { if (open && openIdx < submissions.length - 1) setOpenId(submissions[openIdx + 1].id) },
    onClose: () => { if (open) { setOpenId(null); setError(null) } },
  })

  async function assign(subId: string, awardId: string | null) {
    setError(null)
    const res = await onAssign(subId, awardId)
    if (res && res.error) setError(res.error)
  }

  const awarded = submissions
    .filter(s => awards[s.id])
    .sort((a, b) => (tierById.get(awards[a.id]!)?.order ?? 0) - (tierById.get(awards[b.id]!)?.order ?? 0))

  return (
    <div>
      {wide ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 28, alignItems: 'start' }}>
          <div>
      {/* Image grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
        {submissions.map(s => {
          const award = awards[s.id] ? tierById.get(awards[s.id]!)?.tier : null
          return (
            <button
              key={s.id}
              onClick={() => setOpenId(s.id)}
              aria-label={`${s.imageTitle}${award ? `, ${award.label}` : ''}`}
              style={{
                padding: 0, textAlign: 'left', cursor: 'pointer', overflow: 'hidden', borderRadius: 10,
                background: 'var(--surface-2)', fontFamily: 'inherit',
                border: award ? '2px solid var(--spot-gold)' : '1px solid var(--border-default)',
              }}
            >
              <div style={{ position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface-1)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbUrl} alt={s.imageTitle} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                {award && (
                  <span style={{
                    position: 'absolute', top: 8, left: 8, fontSize: 12, fontWeight: 700,
                    padding: '3px 9px', borderRadius: 9999, background: 'var(--spot-gold)', color: '#fff',
                  }}>
                    {award.label}
                  </span>
                )}
              </div>
              <div style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {s.imageTitle}
                </div>
                {s.memberName && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.memberName}</div>}
              </div>
            </button>
          )
        })}
      </div>

          </div>
          <aside style={{ position: 'sticky', top: 112, maxHeight: 'calc(100vh - 128px)', overflowY: 'auto', paddingRight: 4 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 10px' }}>Awards</h2>
      {/* Award tracker */}
      <div style={{ display: 'flex', flexWrap: 'wrap', flexDirection: wide ? 'column' : 'row', alignItems: wide ? 'stretch' : undefined, gap: 8, marginBottom: 8 }}>
        {awardTypes.map(t => {
          const used  = usedCount[t.id] ?? 0
          const limit = awardLimit(t)
          const full  = used >= limit
          return (
            <span key={t.id} style={{
              fontSize: 13, fontWeight: 600, padding: '5px 12px', borderRadius: 9999,
              background: full ? 'var(--status-success-bg)' : 'var(--surface-1)',
              color:      full ? 'var(--status-success-text)' : 'var(--text-secondary)',
              border:     `1px solid ${full ? 'var(--status-success)' : 'var(--border-default)'}`,
            }}>
              {full ? '✓ ' : ''}{t.label}{limit > 1 ? ` ${used}/${limit}` : ''}
            </span>
          )
        })}
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 20px' }}>
        {totalUsed} of {totalSlots} awards given
      </p>

      {/* Review */}
      <div style={{ marginTop: wide ? 20 : 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 10px' }}>Your awards</h2>
        {awarded.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
            No awards given yet. Tap an image to choose an award for it.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {awarded.map(s => (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px',
                background: 'var(--surface-2)', border: '1px solid var(--border-default)', borderRadius: 8,
              }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbUrl} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{tierById.get(awards[s.id]!)?.tier.label}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.imageTitle}</div>
                </div>
                {!readOnly && (
                  <button onClick={() => setOpenId(s.id)} style={{ background: 'none', border: 'none', color: 'var(--action-primary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                    Change
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {totalUsed < totalSlots && awarded.length > 0 && (
          <p style={{ fontSize: 13, color: 'var(--status-warning-text)', margin: '10px 0 0' }}>
            {totalSlots - totalUsed} {totalSlots - totalUsed === 1 ? 'award is' : 'awards are'} still unused. You can leave awards unused if you prefer.
          </p>
        )}
      </div>

          </aside>
        </div>
      ) : (<>
      {/* Award tracker */}
      <div style={{ display: 'flex', flexWrap: 'wrap', flexDirection: wide ? 'column' : 'row', alignItems: wide ? 'stretch' : undefined, gap: 8, marginBottom: 8 }}>
        {awardTypes.map(t => {
          const used  = usedCount[t.id] ?? 0
          const limit = awardLimit(t)
          const full  = used >= limit
          return (
            <span key={t.id} style={{
              fontSize: 13, fontWeight: 600, padding: '5px 12px', borderRadius: 9999,
              background: full ? 'var(--status-success-bg)' : 'var(--surface-1)',
              color:      full ? 'var(--status-success-text)' : 'var(--text-secondary)',
              border:     `1px solid ${full ? 'var(--status-success)' : 'var(--border-default)'}`,
            }}>
              {full ? '✓ ' : ''}{t.label}{limit > 1 ? ` ${used}/${limit}` : ''}
            </span>
          )
        })}
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 20px' }}>
        {totalUsed} of {totalSlots} awards given
      </p>

      {/* Image grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
        {submissions.map(s => {
          const award = awards[s.id] ? tierById.get(awards[s.id]!)?.tier : null
          return (
            <button
              key={s.id}
              onClick={() => setOpenId(s.id)}
              aria-label={`${s.imageTitle}${award ? `, ${award.label}` : ''}`}
              style={{
                padding: 0, textAlign: 'left', cursor: 'pointer', overflow: 'hidden', borderRadius: 10,
                background: 'var(--surface-2)', fontFamily: 'inherit',
                border: award ? '2px solid var(--spot-gold)' : '1px solid var(--border-default)',
              }}
            >
              <div style={{ position: 'relative', aspectRatio: '4 / 3', background: 'var(--surface-1)' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbUrl} alt={s.imageTitle} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                {award && (
                  <span style={{
                    position: 'absolute', top: 8, left: 8, fontSize: 12, fontWeight: 700,
                    padding: '3px 9px', borderRadius: 9999, background: 'var(--spot-gold)', color: '#fff',
                  }}>
                    {award.label}
                  </span>
                )}
              </div>
              <div style={{ padding: '8px 10px' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {s.imageTitle}
                </div>
                {s.memberName && <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.memberName}</div>}
              </div>
            </button>
          )
        })}
      </div>

      {/* Review */}
      <div style={{ marginTop: wide ? 20 : 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 10px' }}>Your awards</h2>
        {awarded.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
            No awards given yet. Tap an image to choose an award for it.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {awarded.map(s => (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px',
                background: 'var(--surface-2)', border: '1px solid var(--border-default)', borderRadius: 8,
              }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbUrl} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{tierById.get(awards[s.id]!)?.tier.label}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.imageTitle}</div>
                </div>
                {!readOnly && (
                  <button onClick={() => setOpenId(s.id)} style={{ background: 'none', border: 'none', color: 'var(--action-primary)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                    Change
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {totalUsed < totalSlots && awarded.length > 0 && (
          <p style={{ fontSize: 13, color: 'var(--status-warning-text)', margin: '10px 0 0' }}>
            {totalSlots - totalUsed} {totalSlots - totalUsed === 1 ? 'award is' : 'awards are'} still unused. You can leave awards unused if you prefer.
          </p>
        )}
      </div>

      </>)}
      {/* Image + award chooser */}
      {open && (
        <div role="dialog" aria-modal="true" aria-label={open.imageTitle} style={{
          position: 'fixed', inset: 0, zIndex: 9999, background: '#141414',
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(0,0,0,0.45)', flexShrink: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: '#E8E8E8' }}>
              {open.imageTitle}
              <span style={{ marginLeft: 10, fontWeight: 400, color: '#9E9E9E' }}>{openIdx + 1} / {submissions.length}</span>
            </span>
            <button onClick={() => { setOpenId(null); setError(null) }} style={{
              background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8,
              color: '#E8E8E8', padding: '6px 16px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}>
              Done
            </button>
          </div>

          <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.fullUrl} alt={open.imageTitle} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            {openIdx > 0 && (
              <button aria-label="Previous image" onClick={() => setOpenId(submissions[openIdx - 1].id)} style={navBtn('left')}>‹</button>
            )}
            {openIdx < submissions.length - 1 && (
              <button aria-label="Next image" onClick={() => setOpenId(submissions[openIdx + 1].id)} style={navBtn('right')}>›</button>
            )}
          </div>

          <Filmstrip
            items={submissions.map(x => ({ id: x.id, thumbUrl: x.thumbUrl, title: x.imageTitle, badge: awards[x.id] ? tierById.get(awards[x.id]!)?.tier.label : null }))}
            currentIndex={openIdx}
            onPick={i => setOpenId(submissions[i].id)}
          />

          <div style={{ flexShrink: 0, padding: '14px 16px 20px', background: 'rgba(0,0,0,0.55)' }}>
            {error && <p role="alert" style={{ color: '#F09595', fontSize: 13, textAlign: 'center', margin: '0 0 10px' }}>{error}</p>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {awardTypes.map(t => {
                const current = awards[open.id] === t.id
                const used    = usedCount[t.id] ?? 0
                const limit   = awardLimit(t)
                const full    = used >= limit && !current
                return (
                  <button
                    key={t.id}
                    disabled={full || readOnly}
                    onClick={() => assign(open.id, current ? null : t.id)}
                    style={{
                      minHeight: 44, padding: '8px 18px', borderRadius: 8, fontSize: 14, fontWeight: 600, fontFamily: 'inherit',
                      cursor: full ? 'not-allowed' : 'pointer',
                      border:     current ? '2px solid var(--spot-gold)' : '1px solid rgba(255,255,255,0.25)',
                      background: current ? 'var(--spot-gold)' : 'transparent',
                      color:      current ? '#fff' : full ? '#737373' : '#E8E8E8',
                    }}
                  >
                    {current ? '✓ ' : ''}{t.label}
                    {limit > 1 && <span style={{ fontWeight: 400, marginLeft: 6, fontSize: 12 }}>{used}/{limit}</span>}
                    {full && limit === 1 && <span style={{ fontWeight: 400, marginLeft: 6, fontSize: 12 }}>given</span>}
                  </button>
                )
              })}
              {awards[open.id] && !readOnly && (
                <button onClick={() => assign(open.id, null)} style={{
                  minHeight: 44, padding: '8px 18px', borderRadius: 8, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer',
                  background: 'transparent', border: 'none', color: '#9E9E9E', textDecoration: 'underline',
                }}>
                  Remove award
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function navBtn(side: 'left' | 'right'): React.CSSProperties {
  return {
    position: 'absolute', [side]: 12, top: '50%', transform: 'translateY(-50%)',
    background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8,
    color: '#E8E8E8', padding: '10px 16px', cursor: 'pointer', fontSize: 22,
  }
}
