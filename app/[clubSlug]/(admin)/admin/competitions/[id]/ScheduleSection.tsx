'use client'

import { wallClockNow } from '@/lib/time/wall-clock'

import { useState, useTransition } from 'react'
import OutlinedInput from '@mui/material/OutlinedInput'
import Select        from '@mui/material/Select'
import MenuItem      from '@mui/material/MenuItem'
import Divider       from '@mui/material/Divider'
import Typography    from '@mui/material/Typography'
import { updateScheduleField, transitionStatus, updateResultsEvent } from '../actions'
import { ResultsEventDialog, type ResultsData } from './ResultsEventDialog'

type DateField = 'opens_at' | 'closes_at' | 'judging_opens_at' | 'judging_closes_at' | 'round2_opens_at' | 'round2_closes_at'


type Props = {
  id:               string
  status:           string
  opensAt:          string | null
  closesAt:         string | null
  judgingOpensAt:   string | null
  judgingClosesAt:  string | null
  twoRounds?:       boolean
  round2OpensAt?:   string | null
  round2ClosesAt?:  string | null
  results:          ResultsData
  existingVenues:   string[]
}

// ── Formatting helpers ─────────────────────────────────────────────────────────

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

function fmtTime(iso: string | null): string {
  if (!iso) return ''
  const t = iso.slice(11, 16)
  if (!t || t === '00:00') return ''
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${period}`
}

function dayAfter(d: string): string | undefined {
  if (!d) return undefined
  const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + 1)
  return x.toISOString().slice(0, 10)
}

function toDateInput(iso: string | null): string {
  return iso ? iso.slice(0, 10) : ''
}

function toTimeInput(iso: string | null): string {
  if (!iso) return ''
  const t = iso.slice(11, 16)
  return t && t !== '00:00' ? t : ''
}

const visibilityLabels: Record<string, string> = {
  'members-only':     'Members only',
  'members-first':    'Members first, then public',
  'public-same-time': 'Members and public at the same time',
}

// ── Shared sub-components (mirroring wizard style) ────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography sx={{ fontSize: 14, fontWeight: 500, color: 'text.secondary', mb: 0.75, fontFamily: 'inherit' }}>
      {children}
    </Typography>
  )
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span style={{
      display: 'inline-flex', width: 16, height: 16, borderRadius: '50%',
      border: `2px solid ${selected ? 'var(--action-primary)' : 'var(--border-default)'}`,
      alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
      {selected && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--action-primary)', display: 'block' }} />}
    </span>
  )
}

function RadioRow({ selected, onClick, label, sublabel }: {
  selected:  boolean
  onClick:   () => void
  label:     string
  sublabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-start gap-2.5 text-left bg-transparent border-0 cursor-pointer p-0 font-[inherit]"
    >
      <span className="mt-0.5"><RadioDot selected={selected} /></span>
      <span>
        <span className="block text-sm text-content-primary leading-snug">{label}</span>
        {sublabel && <span className="block text-sm text-content-secondary mt-0.5 leading-normal">{sublabel}</span>}
      </span>
    </button>
  )
}

function PathCard({ selected, onClick, title, description }: {
  selected:    boolean
  onClick:     () => void
  title:       string
  description: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex-1 text-left p-4 rounded-lg border-2 cursor-pointer font-[inherit] transition-all"
      style={{
        background:   selected ? 'rgba(26,111,196,0.05)' : 'var(--surface-2)',
        borderColor:  selected ? 'var(--action-primary)' : 'var(--border-default)',
      }}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <RadioDot selected={selected} />
        <span className="text-sm font-semibold" style={{ color: selected ? 'var(--action-primary)' : 'var(--text-primary)' }}>
          {title}
        </span>
      </div>
      <p className="text-sm text-content-secondary leading-relaxed pl-6">{description}</p>
    </button>
  )
}

const inputSx = {
  '& input': { fontSize: 14, fontFamily: 'inherit' },
  '& .MuiOutlinedInput-notchedOutline': { borderRadius: '8px' },
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.05em] text-content-secondary leading-none mb-0.5">{label}</p>
      <p className="text-sm text-content-primary leading-snug">{value}</p>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ScheduleSection({
  id, status, opensAt, closesAt, judgingOpensAt, judgingClosesAt, twoRounds, round2OpensAt, round2ClosesAt, results, existingVenues,
}: Props) {
  const [editing,    setEditing]    = useState<DateField | null>(null)
  const [draftValue, setDraftValue] = useState('')
  const [error,      setError]      = useState('')
  const [savePending,   startSave]   = useTransition()
  const [actionPending, startAction] = useTransition()
  const [showResultsModal, setShowResultsModal] = useState(false)

  const now = wallClockNow()
  const submissionsHaveOpened  = opensAt         ? new Date(opensAt)         <= now : false
  const submissionsHaveClosed  = closesAt        ? new Date(closesAt)        <= now : false
  const judgingWindowHasOpened = judgingOpensAt  ? new Date(judgingOpensAt)  <= now : false
  const judgingWindowHasClosed = judgingClosesAt ? new Date(judgingClosesAt) <= now : false
  const isTerminal = ['closed', 'cancelled', 'results_published'].includes(status)

  function startEdit(field: DateField, currentValue: string | null) {
    if (isTerminal) return
    setEditing(field)
    setDraftValue(toDateInput(currentValue))
    setError('')
  }

  function cancelEdit() { setEditing(null); setDraftValue(''); setError('') }

  function saveEdit(field: DateField) {
    setError('')
    // Round 2 close is end of day, matching the wizard, so the job closes it after the date has fully passed
    const value: string | null = draftValue ? `${draftValue}${field === 'round2_closes_at' ? 'T23:59:59' : 'T00:00:00'}` : null

    if (field === 'closes_at' && opensAt && draftValue && draftValue < toDateInput(opensAt)) {
      setError('Close date cannot be before the open date'); return
    }
    if (field === 'judging_closes_at' && judgingOpensAt && draftValue && draftValue < toDateInput(judgingOpensAt)) {
      setError('Judging close date cannot be before the open date'); return
    }

    if (field === 'round2_opens_at' && judgingClosesAt && draftValue && draftValue <= toDateInput(judgingClosesAt)) {
      setError('Round 2 must open after round 1 closes'); return
    }
    if (field === 'round2_closes_at' && round2OpensAt && draftValue && draftValue < toDateInput(round2OpensAt)) {
      setError('Round 2 close date cannot be before it opens'); return
    }

    startSave(async () => {
      await updateScheduleField(id, field, value)
      setEditing(null)
    })
  }

  const saveBtnCls   = "rounded-md bg-action-primary px-2.5 py-1 text-sm font-medium text-white hover:bg-action-primary-hover disabled:opacity-60 transition-colors"
  const cancelBtnCls = "rounded-md border border-border-default px-2.5 py-1 text-sm font-medium text-content-primary hover:bg-surface-1 transition-colors"
  const editBtnCls   = "text-sm text-action-primary hover:underline disabled:opacity-40 disabled:cursor-default disabled:no-underline"

  function DateRow({
    label, field, value, locked, lockedReason,
  }: {
    label:         string
    field:         DateField
    value:         string | null
    locked?:       boolean
    lockedReason?: string
  }) {
    const isEditing = editing === field
    return (
      <div>
        <div className="flex items-center gap-1.5 mb-1">
          <p className="text-sm font-semibold uppercase tracking-[0.06em] text-content-secondary">{label}</p>
          {locked && !isTerminal && (
            <span className="text-sm text-content-disabled">· past</span>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <OutlinedInput
              size="small" type="date" fullWidth
              value={draftValue}
              onChange={e => setDraftValue(e.target.value)}
              inputProps={{ onClick: e => { try { (e.currentTarget as HTMLInputElement).showPicker?.() } catch { /* needs a user gesture */ } } }}
              sx={{ bgcolor: '#fff', '& input': { fontSize: 15, fontFamily: 'inherit', cursor: 'pointer' }, '& .MuiOutlinedInput-notchedOutline': { borderRadius: '8px' } }}
            />
            {error && <p className="text-sm text-status-error-text">⚠ {error}</p>}
            <div className="flex gap-1.5">
              <button onClick={() => saveEdit(field)} disabled={savePending} className={saveBtnCls}>
                {savePending ? '…' : 'Save'}
              </button>
              <button onClick={cancelEdit} className={cancelBtnCls}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-2">
            <p className="text-sm font-medium text-content-primary leading-snug">
              {value
                ? fmtDate(value)
                : <span className="font-normal text-sm italic text-content-secondary">Not set</span>
              }
            </p>
            {!isTerminal && (
              locked
                ? <span className={`${editBtnCls} text-content-disabled cursor-default`} title={lockedReason}>Locked</span>
                : <button onClick={() => startEdit(field, value)} disabled={editing !== null} className={editBtnCls}>Edit</button>
            )}
          </div>
        )}
      </div>
    )
  }

  function Sep() {
    return (
      <div className="flex items-stretch py-1 px-0.5">
        <div className="w-px bg-border-default rounded-full" />
      </div>
    )
  }

  // "Begin judging" lives in Submission Dates card while judging hasn't opened yet
  const showSubmissionsAction   = status === 'open' && !judgingWindowHasOpened
  // Once the judging window opens (but admin hasn't clicked Begin Judging), prompt from Judging card
  const showJudgingBeginAction  = status === 'open' && judgingWindowHasOpened
  const showJudgingAction       = status === 'judging'

  // Results summary
  const hasResults    = !!results.resultsAt
  const isAutoPublish = results.revealMode === 'auto-publish'
  const resultDateStr = hasResults ? fmtDate(results.resultsAt) : null
  const resultTimeStr = hasResults ? fmtTime(results.resultsAt) : null

  return (
    <section id="schedule">
      <h2 className="mt-[15px] mb-3 text-sm font-medium uppercase tracking-wider text-content-secondary">Schedule</h2>

      <div className="flex items-stretch gap-2">

        {/* ── Submission Dates ─────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 rounded-xl border border-border-default bg-surface-2 px-4 py-3 flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-content-secondary leading-none">Submission Dates</p>

          <DateRow label="Opens"  field="opens_at"  value={opensAt}  locked={submissionsHaveOpened} lockedReason="The submission window has already opened." />
          <div className="border-t border-border-subtle pt-2">
            <DateRow label="Closes" field="closes_at" value={closesAt} locked={submissionsHaveClosed} lockedReason="The submission window has already closed." />
          </div>

          {showSubmissionsAction && (
            <div className="mt-auto pt-2 border-t border-border-subtle">
              <button
                disabled={actionPending}
                onClick={() => startAction(() => transitionStatus(id, 'judging'))}
                className="inline-flex items-center rounded-lg bg-action-primary px-4 py-2 text-sm font-medium text-white hover:bg-action-primary-hover transition-colors disabled:opacity-60"
              >
                {actionPending ? 'Updating…' : submissionsHaveClosed ? 'Begin judging →' : 'Close submissions & begin judging →'}
              </button>
            </div>
          )}
        </div>

        <Sep />

        {/* ── Judging Dates ────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 rounded-xl border border-border-default bg-surface-2 px-4 py-3 flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-content-secondary leading-none">Judging Dates</p>

          <DateRow label="Opens"  field="judging_opens_at"  value={judgingOpensAt}  locked={judgingWindowHasOpened} lockedReason="The judging window has already opened." />
          <div className="border-t border-border-subtle pt-2">
            <DateRow label="Closes" field="judging_closes_at" value={judgingClosesAt} locked={judgingWindowHasClosed} lockedReason="The judging window has already closed." />
          </div>
          {twoRounds && (
            <>
              <div className="border-t border-border-subtle pt-2">
                <DateRow label="Round 2 opens" field="round2_opens_at" value={round2OpensAt ?? null} locked={!!round2OpensAt && new Date(round2OpensAt) <= now} lockedReason="Round 2 has already opened." />
              </div>
              <div className="border-t border-border-subtle pt-2">
                <DateRow label="Round 2 closes" field="round2_closes_at" value={round2ClosesAt ?? null} locked={!!round2ClosesAt && new Date(round2ClosesAt) <= now} lockedReason="Round 2 has already closed." />
              </div>
            </>
          )}

          {showJudgingBeginAction && (
            <div className="mt-auto pt-2 border-t border-border-subtle">
              <button
                disabled={actionPending}
                onClick={() => startAction(() => transitionStatus(id, 'judging'))}
                className="inline-flex items-center rounded-lg bg-action-primary px-4 py-2 text-sm font-medium text-white hover:bg-action-primary-hover transition-colors disabled:opacity-60"
              >
                {actionPending ? 'Updating…' : 'Begin judging →'}
              </button>
            </div>
          )}
          {showJudgingAction && (
            <div className="mt-auto pt-2 border-t border-border-subtle">
              <button
                disabled={actionPending}
                onClick={() => startAction(() => transitionStatus(id, 'results_pending'))}
                className="inline-flex items-center rounded-lg border border-border-default bg-surface-1 px-4 py-2 text-sm font-medium text-content-secondary hover:bg-surface-0 transition-colors disabled:opacity-60"
              >
                {actionPending ? 'Updating…' : 'Mark judging complete'}
              </button>
            </div>
          )}
        </div>

        <Sep />

        {/* ── Results ──────────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 rounded-xl border border-border-default bg-surface-2 px-4 py-3 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-content-secondary leading-none">Results announcement</p>
            {!isTerminal && (
              <button type="button" onClick={() => setShowResultsModal(true)} className={editBtnCls}>Edit</button>
            )}
          </div>

          {hasResults ? (
            <>
              {/* Reveal mode — always shown */}
              <InfoRow
                label="Reveal"
                value={results.revealMode === 'auto-publish' ? 'Published automatically' : 'At a meeting or event'}
              />

              {/* Date & time */}
              {results.resultsAt && (
                <div className="border-t border-border-subtle pt-2">
                  <InfoRow
                    label={results.revealMode === 'auto-publish' ? 'Publishes' : 'Event date'}
                    value={`${resultDateStr}${resultTimeStr ? ` · ${resultTimeStr}` : ''}`}
                  />
                </div>
              )}

              {/* Event type — meeting only */}
              {results.revealMode !== 'auto-publish' && results.resultsEventType && (
                <div className="border-t border-border-subtle pt-2">
                  <InfoRow label="Type" value={results.resultsEventType} />
                </div>
              )}

              {/* Location — meeting only */}
              {results.revealMode !== 'auto-publish' && results.locationMode && (() => {
                const { locationMode, locationVenue } = results
                let value: string | null = null
                if (locationMode === 'not-confirmed') value = 'Not yet confirmed'
                else if (locationMode === 'online')   value = locationVenue ? `Online · ${locationVenue}` : 'Online'
                else if (locationMode === 'in-person') value = locationVenue || 'In person (venue TBC)'
                return value ? (
                  <div className="border-t border-border-subtle pt-2">
                    <InfoRow label="Location" value={value} />
                  </div>
                ) : null
              })()}

              {/* Publish timing — meeting only */}
              {results.revealMode !== 'auto-publish' && results.publishTiming && (() => {
                const { publishTiming, publishSpecificAt } = results
                let value: string | null = null
                if (publishTiming === 'event-start')   value = 'At event end time'
                else if (publishTiming === 'manual')   value = 'Manually by admin'
                else if (publishTiming === 'specific-time') {
                  value = publishSpecificAt
                    ? `${fmtDate(publishSpecificAt)}${fmtTime(publishSpecificAt) ? ` · ${fmtTime(publishSpecificAt)}` : ''}`
                    : 'Time not set'
                }
                return value ? (
                  <div className="border-t border-border-subtle pt-2">
                    <InfoRow label="Goes live" value={value} />
                  </div>
                ) : null
              })()}

              {/* Visibility */}
              {results.publishVisibility && (() => {
                const { publishVisibility, publicVisibilityDelay } = results
                let value = visibilityLabels[publishVisibility] ?? publishVisibility
                if (publishVisibility === 'members-first') {
                  value = `Members first, then public after ${publicVisibilityDelay ?? 24}h`
                }
                return (
                  <div className="border-t border-border-subtle pt-2">
                    <InfoRow label="Visible to" value={value} />
                  </div>
                )
              })()}
            </>
          ) : (
            <p className="text-sm italic text-content-secondary mt-0.5">Not set</p>
          )}
        </div>

      </div>

      {showResultsModal && (
        <ResultsEventDialog
          results={results}
          existingVenues={existingVenues}
          onClose={() => setShowResultsModal(false)}
          minDate={judgingClosesAt ? toDateInput(judgingClosesAt) : ''}
          onSave={async (data) => {
            const res = await updateResultsEvent(id, data)
            if (!res.error) setShowResultsModal(false)
            return res
          }}
        />
      )}
    </section>
  )
}
