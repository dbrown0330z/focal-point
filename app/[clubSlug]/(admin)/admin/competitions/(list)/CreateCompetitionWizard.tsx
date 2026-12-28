'use client'

import ToggleChip from '@/components/ui/ToggleChip'
import { useState, useTransition, useEffect, useRef, createContext, useContext } from 'react'
import { useRouter } from 'next/navigation'
import { Collapse, Dialog, Switch, Button, TextField } from '@mui/material'
import { saveJudge } from '../../judges/actions'
import { createCompetitionFromSchedule } from '../actions'
import { AWARD_SETS, matchesAwardSet } from '@/lib/award-sets'
import { saveTemplate }                from './templates/actions'
import {
  defaultConfig, defaultSchedule, CLUB_DEFAULTS, PRESET_DEFAULTS,
  type CompetitionConfig, type CompetitionSchedule, type CompetitionType,
  type JudgingPreset, type ImageReusePolicy, type JudgeCommentsSetting,
} from '@/types/competition'

// ─── Types ────────────────────────────────────────────────────────────────────

type Template = { id: string; name: string; config: CompetitionConfig }

// ─── Color palettes ───────────────────────────────────────────────────────────

const C_LIGHT = {
  surface:            '#FFFFFF',
  sunken:             '#F7F8FA',
  inputBg:            '#FFFFFF',
  accent:             '#1A6FC4',
  accentBorder:       '#155AA3',
  accentChipBg:       'rgba(26,111,196,0.08)',
  accentChipBorder:   'rgba(26,111,196,0.3)',
  stepCurrent:        '#1A6FC4',
  stepDone:           '#3E5066',
  stepPending:        'rgba(0,0,0,.09)',
  link:               '#1A6FC4',
  linkHover:          '#155AA3',
  textPrimary:        '#131F2E',
  textBody:           '#26374C',
  textOnChip:         '#131F2E',
  textSecondary:      '#5A6C82',
  textMuted:          '#52647A',
  textLabel:          '#52647A',
  textFaint:          '#5A6C82',
  textEyebrow:        '#52647A',
  custom:             '#7B6B38',
  customBorder:       'rgba(123,107,56,0.35)',
  rule:               '#D8DDE7',
  ruleSoft:           '#EDF0F5',
  bandChipBg:         '#F7F8FA',
  dimLabel:           '#52647A',
  dimDesc:            '#5A6C82',
  inputBorder:        '#8A98AB',
  inputBorderAccent:  'rgba(26,111,196,.35)',
  border:             'rgba(0,0,0,.14)',
  borderSubtle:       'rgba(0,0,0,.08)',
  indentBorder:       'rgba(26,111,196,.25)',
  changeHighlight:    '#7B6B38',
  stepDoneBorder:     'rgba(26,111,196,.2)',
  stepCurrentGlow:    '0 0 0 4px rgba(26,111,196,.15)',
  catBtnUnselBorder:  'rgba(0,0,0,.1)',
  error:              '#D32F2F',
}

type CType = typeof C_LIGHT
const ThemeCtx = createContext<CType>(C_LIGHT)

function differs(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) !== JSON.stringify(b)
}

function addDays(dateStr: string, days: number): string {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().split('T')[0]
}

function fmtDate(dateStr: string) {
  if (!dateStr) return ''
  return new Date(dateStr + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

function fmtTime(timeStr: string) {
  if (!timeStr) return ''
  const [h, m] = timeStr.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function ProvChip({ isCustom, resetTo, onReset, chipText = 'Club default', customText = 'Custom' }: {
  isCustom: boolean; resetTo: string; onReset: () => void
  chipText?: string; customText?: string
}) {
  const c = useContext(ThemeCtx)
  const chip: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    fontSize: 11.5, letterSpacing: '.03em', borderRadius: 5,
    padding: '2px 7px', border: `1px solid ${isCustom ? c.customBorder : c.inputBorder}`,
    color: isCustom ? c.custom : c.textLabel,
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={chip}>{isCustom ? customText : chipText}</span>
      {isCustom && (
        <button onClick={onReset} style={{
          fontSize: 11.5, color: c.link, background: 'none', border: 'none',
          cursor: 'pointer', padding: 0,
        }}>
          Reset to {resetTo}
        </button>
      )}
    </div>
  )
}

function InlineChip({ label }: { label: string }) {
  const c = useContext(ThemeCtx)
  return (
    <span style={{
      fontSize: 11, letterSpacing: '.03em', borderRadius: 5, whiteSpace: 'nowrap',
      padding: '2px 7px', border: `1px solid ${c.inputBorder}`, color: c.textLabel,
    }}>
      {label}
    </span>
  )
}

function BandChip({ label, dim }: { label: string; dim?: boolean }) {
  const c = useContext(ThemeCtx)
  return (
    <span style={{
      fontSize: 12.5, background: c.bandChipBg,
      border: `1px solid ${c.rule}`, borderRadius: 6,
      padding: '5px 10px', color: dim ? c.dimDesc : c.textSecondary,
    }}>
      {label}
    </span>
  )
}

function TogRow({ label, on, onChange, onDesc, offDesc, narrow, labelExtra, locked, lockedNote, children }: {
  label: string; on: boolean; onChange: (v: boolean) => void
  onDesc: string; offDesc: string; narrow?: boolean
  locked?: boolean; lockedNote?: string
  labelExtra?: React.ReactNode; children?: React.ReactNode
}) {
  const c = useContext(ThemeCtx)

  const lc = on ? c.textBody : c.dimLabel
  const dc = on ? c.textMuted : c.dimDesc
  const desc = locked && lockedNote ? lockedNote : (on ? 'On — ' : 'Off — ') + (on ? onDesc : offDesc)
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 260px', gap: 24, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span style={{ fontSize: 14.5, fontWeight: 500, color: lc }}>{label}</span>
            {labelExtra}
          </div>
          <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5, color: dc, maxWidth: '56ch' }}>{desc}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: 2 }}>
          <Switch size="small" checked={on} disabled={locked} onChange={e => onChange(e.target.checked)} />
        </div>
      </div>
      {children}
    </div>
  )
}

function ChildRow({ children }: { children: React.ReactNode }) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{
      marginTop: 12, marginLeft: 18, paddingLeft: 22,
      borderLeft: `2px solid ${c.indentBorder}`,
    }}>
      {children}
    </div>
  )
}

function Stepper({ value, min, max, onChange }: {
  value: number; min: number; max?: number; onChange: (v: number) => void
}) {
  const c = useContext(ThemeCtx)
  const clamp = (n: number) => Math.max(min, max !== undefined ? Math.min(max, n) : n)
  const [draft, setDraft] = useState<string | null>(null)
  const dec = () => onChange(clamp(value - 1))
  const inc = () => onChange(clamp(value + 1))
  const commit = () => {
    if (draft !== null && draft.trim() !== '' && !Number.isNaN(Number(draft))) onChange(clamp(Math.round(Number(draft))))
    setDraft(null)
  }
  const btn: React.CSSProperties = {
    width: 28, height: 28, borderRadius: 6, border: 'none', background: 'transparent',
    color: c.textSecondary, fontSize: 16, cursor: 'pointer', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
  }
  return (
    <div style={{
      display: 'flex', gap: 3, alignItems: 'center', padding: 3,
      background: c.inputBg, border: `1px solid ${c.inputBorder}`, borderRadius: 9,
    }}>
      <button type="button" aria-label="Decrease" style={btn} onClick={dec}>−</button>
      <input
        inputMode="numeric" aria-label="Value"
        value={draft ?? String(value)}
        onFocus={e => e.currentTarget.select()}
        onChange={e => setDraft(e.target.value.replace(/[^0-9]/g, ''))}
        onBlur={commit}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit(); e.currentTarget.blur() } }}
        style={{
          width: 44, textAlign: 'center', fontSize: 15, fontWeight: 600, color: c.textPrimary,
          background: 'transparent', border: 'none', outline: 'none', fontFamily: 'inherit',
        }}
      />
      <button type="button" aria-label="Increase" style={btn} onClick={inc}>+</button>
    </div>
  )
}

function Sel({ value, onChange, options, width, placeholder, addLabel, onAdd }: {
  value: string; onChange: (v: string) => void
  options: { value: string; label: string }[]
  width?: number; placeholder?: string
  addLabel?: string; onAdd?: () => void
}) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', width: width ?? 'auto' }}>
      <select
        value={value}
        onChange={e => { if (e.target.value === '__add__') { onAdd?.() } else onChange(e.target.value) }}
        style={{
          appearance: 'none', background: c.inputBg, border: `1px solid ${c.inputBorder}`,
          borderRadius: 9, padding: '8px 32px 8px 12px', fontSize: 14, color: value ? c.textBody : c.textLabel,
          cursor: 'pointer', width: '100%', minWidth: width ?? 150, fontFamily: 'inherit',
          colorScheme: 'light',
        }}
      >
        {placeholder && <option value="" disabled style={{ background: '#FFFFFF', color: '#1A1A1A' }}>{placeholder}</option>}
        {options.map(o => <option key={o.value} value={o.value} style={{ background: '#FFFFFF', color: '#1A1A1A' }}>{o.label}</option>)}
        {onAdd && <option value="__add__" style={{ background: '#FFFFFF', color: '#1A6FC4' }}>{addLabel ?? '+ Add new…'}</option>}
      </select>
      <span style={{ position: 'absolute', right: 10, pointerEvents: 'none', fontSize: 10, color: c.textLabel }}>▾</span>
    </div>
  )
}

function TextInput({ value, onChange, placeholder, maxWidth, error, hint, autoFocus }: {
  value: string; onChange: (v: string) => void; placeholder?: string
  maxWidth?: number; error?: string; hint?: string; autoFocus?: boolean
}) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{ maxWidth: maxWidth ?? 420 }}>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        style={{
          width: '100%', boxSizing: 'border-box',
          background: c.inputBg, border: `1px solid ${error ? c.error : c.inputBorderAccent}`,
          borderRadius: 9, padding: '11px 14px', fontSize: 15,
          color: c.textPrimary, fontFamily: 'inherit',
          outline: 'none',
        }}
      />
      {hint && !error && <div style={{ marginTop: 6, fontSize: 12.5, color: c.textMuted }}>{hint}</div>}
      {error && <div style={{ marginTop: 6, fontSize: 12.5, color: c.error }}>{error}</div>}
    </div>
  )
}

function openPicker(e: React.MouseEvent<HTMLInputElement>) {
  try { e.currentTarget.showPicker?.() } catch { /* needs a user gesture */ }
}

function DateInput({ value, onChange, label }: {
  value: string; onChange: (v: string) => void; label?: string
}) {
  const c = useContext(ThemeCtx)
  return (
    <div>
      {label && <div style={{ fontSize: 12.5, color: c.textLabel, marginBottom: 6 }}>{label}</div>}
      <input
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        onClick={openPicker}
        style={{
          background: c.inputBg, border: `1px solid ${c.inputBorder}`,
          borderRadius: 9, padding: '8px 12px', fontSize: 14,
          color: c.textPrimary, colorScheme: 'light',
          fontFamily: 'inherit', cursor: 'pointer',
        }}
      />
    </div>
  )
}

function OptionCard({ selected, onClick, title, desc, unavailable, badge }: {
  selected: boolean; onClick: () => void; title: string; desc: string
  unavailable?: boolean; badge?: string
}) {
  const c = useContext(ThemeCtx)
  return (
    <button
      onClick={unavailable ? undefined : onClick}
      disabled={unavailable}
      style={{
        textAlign: 'left', width: '100%', borderRadius: 10, padding: '14px 16px',
        background: unavailable ? c.sunken : selected ? c.accentChipBg : c.sunken,
        border: `1.5px solid ${selected ? c.stepCurrent : c.stepPending}`,
        boxShadow: selected ? `0 0 0 1px ${c.accentChipBorder}` : 'none',
                cursor: unavailable ? 'default' : 'pointer',
        transition: 'border-color .12s',
        fontFamily: 'inherit',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <div style={{
          width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
          border: `1.5px solid ${selected ? c.stepCurrent : c.border}`,
          background: selected ? c.stepCurrent : 'transparent',
          boxShadow: selected ? `inset 0 0 0 3.5px ${c.surface}` : 'none',
        }} />
        <span style={{ fontSize: 14.5, fontWeight: 600, color: c.textPrimary }}>{title}</span>
        {badge && (
          <span style={{
            fontSize: 11, padding: '2px 7px', borderRadius: 5,
            border: `1px solid ${c.inputBorder}`, color: c.textLabel,
          }}>{badge}</span>
        )}
      </div>
      <div style={{ marginTop: 7, paddingLeft: 27, fontSize: 13, lineHeight: 1.5, color: c.textMuted }}>{desc}</div>
    </button>
  )
}

const STEP_LABELS = ['Basics', 'Type', 'Entries', 'Judging', 'Recognition', 'Review', 'Schedule']
function BarStepper({ step, onStep }: { step: number; onStep: (s: number) => void }) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STEP_LABELS.length},1fr)`, gap: 10, marginTop: 22 }}>
      {STEP_LABELS.map((label, i) => {
        const n = i + 1
        const done    = n < step
        const current = n === step
        const barColor = done ? c.stepDone : current ? c.stepCurrent : c.stepPending
        const lblColor = current ? c.textPrimary : done ? c.textSecondary : c.textEyebrow
        const lblWeight = current ? 600 : 400
        return (
          <button
            key={n}
            onClick={() => onStep(n)}
            tabIndex={-1}
            aria-current={current ? 'step' : undefined}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
          >
            <div style={{ height: 3, borderRadius: 2, background: barColor }} />
            <div style={{ marginTop: 7, fontSize: 12.5, fontWeight: lblWeight, color: lblColor }}>{label}</div>
          </button>
        )
      })}
    </div>
  )
}

function Band({ label, subLine, children, gutterExtra }: {
  label: string; subLine?: string; children: React.ReactNode; gutterExtra?: React.ReactNode
}) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{
      display: 'flex', gap: 32, padding: '24px 32px 26px',
      borderTop: `1px solid ${c.rule}`,
    }}>
      <div style={{ width: 176, flexShrink: 0, paddingTop: 2 }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: c.textLabel }}>
          {label}
        </div>
        {subLine && <div style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.5, color: c.textFaint }}>{subLine}</div>}
        {gutterExtra}
      </div>
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  )
}

function Rows({ children }: { children: React.ReactNode }) {
  const c = useContext(ThemeCtx)
  const items = (Array.isArray(children) ? (children as unknown[]).flat() : [children]).filter(Boolean)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {items.map((child, i) => (
        <div key={i} style={{ paddingTop: i > 0 ? 16 : 0, borderTop: i > 0 ? `1px solid ${c.ruleSoft}` : 'none' }}>
          {child as React.ReactNode}
        </div>
      ))}
    </div>
  )
}

function Row({ label, desc, children, narrow, labelExtra }: {
  label: string; desc?: string; children?: React.ReactNode
  narrow?: boolean; labelExtra?: React.ReactNode
}) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: narrow ? '1fr 120px' : '1fr 260px',
      gap: 24, alignItems: 'start',
    }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 14.5, fontWeight: 500, color: c.textBody }}>
          <span>{label}</span>{labelExtra}
        </div>
        {desc && <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5, color: c.textMuted, maxWidth: '52ch' }}>{desc}</div>}
      </div>
      {children && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 7 }}>
          {children}
        </div>
      )}
    </div>
  )
}

function DefFooter({ note, linkText, linkHref }: {
  note: React.ReactNode; linkText?: string; linkHref?: string
}) {
  const c = useContext(ThemeCtx)
  return (
    <div style={{
      background: c.sunken, borderTop: `1px solid ${c.rule}`,
      padding: '14px 32px', display: 'flex', justifyContent: 'space-between',
      alignItems: 'center', flexShrink: 0,
    }}>
      <span style={{ fontSize: 12.5, color: c.textMuted }}>{note}</span>
      {linkHref && (
        <a href={linkHref}
          target="_blank" rel="noopener noreferrer"
          style={{ fontSize: 12.5, color: c.link, textDecoration: 'none', whiteSpace: 'nowrap' }}>
          {linkText ?? 'Manage competition defaults'} ↗
        </a>
      )}
    </div>
  )
}

// ─── Constants ────────────────────────────────────────────────────────────────

const JUDGE_COUNT_OPTIONS = [1,2,3,4,5].map(n => ({ value: String(n), label: n === 1 ? '1 judge' : `${n} judges` }))

const COMMENT_OPTIONS: { value: JudgeCommentsSetting; label: string }[] = [
  { value: 'none',     label: 'None'     },
  { value: 'optional', label: 'Optional' },
  { value: 'required', label: 'Required' },
]

const REUSE_OPTIONS: { value: ImageReusePolicy; label: string }[] = [
  { value: 'once-per-type',   label: 'Once per competition type' },
  { value: 'once-per-season', label: 'Once per season' },
  { value: 'once-ever',       label: 'Once ever' },
  { value: 'unrestricted',    label: 'Unrestricted' },
]

const PRESET_OPTIONS: { value: JudgingPreset; label: string; desc: string; best: string }[] = [
  { value: 'simple-scored', label: 'Ranked scoring', desc: 'Judges give each image a number; members see their score and where it ranked.', best: 'Best for monthly salons and regular club competitions.' },
  { value: 'salon',         label: 'Accept/decline salon', desc: 'Judges accept or decline each image against a score threshold; accepted images make the show.', best: 'Best for traditional salons and exhibitions.' },
  { value: 'awards-only',   label: 'Awards only',   desc: 'No numeric scores — judges name placings and honourable mentions.',                best: 'Best for themed nights and end-of-season shows.' },
  { value: 'member-vote',   label: 'Member vote',   desc: 'Members rank the entries themselves; votes are tallied on close.',                  best: "Best for club choice and people's-choice rounds." },
  { value: 'end-of-year',   label: 'End of year',   desc: "Entries are drawn from the season's results and judged as a final round.",        best: 'Best for annual competitions and trophy nights.' },
]

const STARTER_TOP_SCORE = Math.max(0, ...(CLUB_DEFAULTS.recognitionDefaults.benchmark?.bands ?? []).map(b => Number(/(\d+(?:\.\d+)?) or above/.exec(b)?.[1] ?? 0)))
const STARTER_BANDS = [...(CLUB_DEFAULTS.recognitionDefaults.benchmark?.bands ?? [])].reverse()

// ─── Step 1 — Basics ──────────────────────────────────────────────────────────

function Step1({ name, onName, showFriendly, onShowFriendly, friendlyName, onFriendlyName,
  start, onStart, templates, selectedTemplateId, onSelectTemplate, clubSlug,
  levelsEnabled, useLevels, onUseLevels }: {
  levelsEnabled: boolean; useLevels: boolean; onUseLevels: (v: boolean) => void
  name: string; onName: (v: string) => void
  showFriendly: boolean; onShowFriendly: (v: boolean) => void
  friendlyName: string; onFriendlyName: (v: string) => void
  start: 'template' | 'scratch'; onStart: (v: 'template' | 'scratch') => void
  templates: Template[]; selectedTemplateId: string | null
  onSelectTemplate: (id: string | null) => void; clubSlug: string
}) {
  const c = useContext(ThemeCtx)
  return (
    <>
      <Band label="Name" subLine="Required to publish">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <TextInput
            value={name}
            onChange={onName}
            placeholder="e.g. August 2026"
            autoFocus
            hint="How it appears to admins and members in the competition list."
          />
          {!showFriendly && (
            <button
              onClick={() => onShowFriendly(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: c.link, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              Add a member-friendly name <span style={{ fontSize: 10 }}>▾</span>
            </button>
          )}
          {showFriendly && (
            <TextInput
              value={friendlyName}
              onChange={onFriendlyName}
              placeholder="Member-friendly name (optional)"
              hint="Shown on the calendar and in member-facing views."
            />
          )}
        </div>
      </Band>

      {levelsEnabled && (
        <Band label="Skill levels" subLine="Uses the levels set on the Members page">
          <TogRow label="Judge and award by skill level" on={useLevels} onChange={onUseLevels}
            onDesc="Each member competes within their own level. Awards and results are grouped by level."
            offDesc="Everyone competes together, as usual." />
        </Band>
      )}

      <Band label="Starting point" subLine="Sets the next four steps">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <OptionCard
              selected={start === 'template'}
              onClick={() => onStart('template')}
              title="Use a template"
              desc="Prefills entries, judging and recognition."
            />
            <OptionCard
              selected={start === 'scratch'}
              onClick={() => onStart('scratch')}
              title="Start from scratch"
              desc="Every setting falls back to your club defaults."
            />
          </div>
          {start === 'template' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Sel
                value={selectedTemplateId ?? ''}
                onChange={id => onSelectTemplate(id || null)}
                options={templates.map(t => ({ value: t.id, label: t.name }))}
                placeholder={templates.length === 0 ? 'No templates yet' : undefined}
                width={280}
              />
            </div>
          )}
        </div>
      </Band>
    </>
  )
}

// ─── Step 2 — Entries & submissions ───────────────────────────────────────────

function Step2({ config, onChange, clubCategories, includedCats, onIncludedCats,
  baseline, start }: {
  config: CompetitionConfig; onChange: (p: Partial<CompetitionConfig>) => void
  clubCategories: string[]; includedCats: string[]; onIncludedCats: (cats: string[]) => void
  baseline: CompetitionConfig; start: 'template' | 'scratch'
}) {
  const c = useContext(ThemeCtx)
  const provText   = start === 'template' ? 'From template' : 'Club default'
  const customText = 'Changed for this competition'

  const perMemberCustom = differs(config.maxEntriesPerMember, baseline.maxEntriesPerMember)
  const perCatCustom    = differs(config.maxEntriesPerCategory, baseline.maxEntriesPerCategory)
  const reuseCustom     = differs(config.imageReusePolicy, baseline.imageReusePolicy)
  const withdrawCustom  = differs(config.allowWithdrawals, baseline.allowWithdrawals)
  const edgeCustom      = differs([config.imageLongEdgePreset, config.imageLongEdgeCustom], [baseline.imageLongEdgePreset, baseline.imageLongEdgeCustom])
  const captureCustom   = differs([config.requireCaptureDate, config.captureDateAmount, config.captureDateUnit], [baseline.requireCaptureDate, baseline.captureDateAmount, baseline.captureDateUnit])

  const toggleCat = (cat: string) => {
    const next = includedCats.includes(cat)
      ? includedCats.filter(cc => cc !== cat)
      : [...includedCats, cat]
    onIncludedCats(next)
  }

  return (
    <>
      <Band label="Categories" subLine={`${includedCats.length} in this competition`}>
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {clubCategories.map(cat => (
              <ToggleChip key={cat} label={cat} selected={includedCats.includes(cat)} onClick={() => toggleCat(cat)} />
            ))}
          </div>
          <div style={{ marginTop: 10, fontSize: 14, color: c.textLabel }}>
            Tap a category to include or exclude it for this competition.
          </div>
        </div>
      </Band>

      <Band label="Entry limits" subLine="How much a member may submit">
        <Rows>
          <Row label="Entries per member" desc="Total images one member may submit to this competition.">
            <Stepper value={config.maxEntriesPerMember} min={1}
              onChange={v => onChange({ maxEntriesPerMember: v })} />
            <ProvChip isCustom={perMemberCustom}
              resetTo={String(baseline.maxEntriesPerMember)}
              onReset={() => onChange({ maxEntriesPerMember: baseline.maxEntriesPerMember })}
              chipText={provText} customText={customText} />
          </Row>
          <Row label="Entries per category"
            desc="Cap within a single category, inside the per-member total.">
            <Stepper value={config.maxEntriesPerCategory ?? 1} min={1}
              onChange={v => onChange({ maxEntriesPerCategory: v })} />
            <ProvChip isCustom={perCatCustom}
              resetTo={String(baseline.maxEntriesPerCategory ?? 1)}
              onReset={() => onChange({ maxEntriesPerCategory: baseline.maxEntriesPerCategory })}
              chipText={provText} customText={customText} />
          </Row>
        </Rows>
      </Band>

      <Band label="Files & eligibility" subLine="What counts as a valid entry">
        <Rows>
          <Row label="Long edge maximum" desc={
            config.imageLongEdgePreset === '1920' ? '1920 px matches standard HD projector resolution.' :
            config.imageLongEdgePreset === '1400' ? '1400 px matches legacy 4:3 projector resolution.' :
            config.imageLongEdgePreset === '3840' ? '3840 px matches 4K display resolution.' :
            'Images are resized to this many pixels on the long edge.'}>
            <Sel value={config.imageLongEdgePreset}
              onChange={v => onChange({ imageLongEdgePreset: v as CompetitionConfig['imageLongEdgePreset'] })}
              options={[
                { value: '1920', label: '1920 px (HD)' }, { value: '1400', label: '1400 px' },
                { value: '3840', label: '3840 px (4K)' }, { value: 'custom', label: 'Custom' },
              ]} width={160} />
            {config.imageLongEdgePreset === 'custom' && (
              <Stepper value={config.imageLongEdgeCustom ?? 1920} min={400} max={8000}
                onChange={v => onChange({ imageLongEdgeCustom: v })} />
            )}
            <ProvChip isCustom={edgeCustom}
              resetTo={baseline.imageLongEdgePreset === 'custom' ? `${baseline.imageLongEdgeCustom ?? ''} px` : `${baseline.imageLongEdgePreset} px`}
              onReset={() => onChange({ imageLongEdgePreset: baseline.imageLongEdgePreset, imageLongEdgeCustom: baseline.imageLongEdgeCustom })}
              chipText={provText} customText={customText} />
          </Row>
          <Row label="Capture date" desc={config.requireCaptureDate
            ? `Images must have been taken within the last ${config.captureDateAmount} ${config.captureDateUnit}.`
            : 'Images can have been taken at any time.'}>
            <Sel value={config.requireCaptureDate ? 'on' : 'off'}
              onChange={v => onChange({ requireCaptureDate: v === 'on' })}
              options={[{ value: 'off', label: 'Not required' }, { value: 'on', label: 'Required' }]} width={150} />
            {config.requireCaptureDate && (
              <>
                <Stepper value={config.captureDateAmount} min={1} max={99}
                  onChange={v => onChange({ captureDateAmount: v })} />
                <Sel value={config.captureDateUnit}
                  onChange={v => onChange({ captureDateUnit: v as 'years' | 'months' })}
                  options={[{ value: 'months', label: 'months' }, { value: 'years', label: 'years' }]} width={110} />
              </>
            )}
            <ProvChip isCustom={captureCustom}
              resetTo={baseline.requireCaptureDate ? `${baseline.captureDateAmount} ${baseline.captureDateUnit}` : 'not required'}
              onReset={() => onChange({ requireCaptureDate: baseline.requireCaptureDate, captureDateAmount: baseline.captureDateAmount, captureDateUnit: baseline.captureDateUnit })}
              chipText={provText} customText={customText} />
          </Row>
          <Row label="Re-entering an image" desc={
            config.imageReusePolicy === 'once-ever'       ? 'An image can only be entered once, ever.' :
            config.imageReusePolicy === 'once-per-season' ? 'An image can only be entered once per season.' :
            config.imageReusePolicy === 'unrestricted'    ? 'Images may be re-entered freely.' :
            'An image can be entered once in each competition type (for example once in a digital and once in a print competition), but not twice in the same type.'
          }>
            <Sel value={config.imageReusePolicy}
              onChange={v => onChange({ imageReusePolicy: v as ImageReusePolicy })}
              options={REUSE_OPTIONS} width={190} />
            <ProvChip isCustom={reuseCustom}
              resetTo={baseline.imageReusePolicy}
              onReset={() => onChange({ imageReusePolicy: baseline.imageReusePolicy })}
              chipText={provText} customText={customText} />
          </Row>
          <TogRow
            label="Allow withdrawals"
            on={config.allowWithdrawals}
            onChange={v => onChange({ allowWithdrawals: v })}
            onDesc="members can pull their entry back before submissions close."
            offDesc="entries are final once submitted."
          />
          {withdrawCustom && (
            <div style={{ paddingTop: 6 }}>
              <ProvChip isCustom={withdrawCustom}
                resetTo={baseline.allowWithdrawals ? 'on' : 'off'}
                onReset={() => onChange({ allowWithdrawals: baseline.allowWithdrawals })}
                chipText={provText} customText={customText} />
            </div>
          )}
        </Rows>
      </Band>
    </>
  )
}

// ─── Competition type (derived from the stored judging preset) ───────────────

type CompKind = 'judged' | 'awards' | 'vote'
const kindOf = (p: JudgingPreset): CompKind =>
  p === 'awards-only' ? 'awards' : p === 'member-vote' ? 'vote' : 'judged'

// Club vote needs a member ballot and tally screen, which are not built yet. Flip to true when they ship.
const CLUB_VOTE_ENABLED = false

function NotApplicable({ label, why }: { label: string; why: string }) {
  const c = useContext(ThemeCtx)
  return (
    <Band label={label} subLine="Not applicable">
      <div style={{ fontSize: 13.5, color: c.textMuted, lineHeight: 1.6, maxWidth: '56ch' }}>{why}</div>
    </Band>
  )
}

// ─── Step 2 — Competition type ────────────────────────────────────────────────

function StepCompType({ config, onChange, baseline }: {
  config: CompetitionConfig; onChange: (p: Partial<CompetitionConfig>) => void; baseline: CompetitionConfig
}) {
  const kind = kindOf(config.judgingPreset)
  const choose = (k: CompKind) => {
    if (k === kind) return
    if (k === 'judged') {
      onChange({
        judgingPreset: 'simple-scored', ...PRESET_DEFAULTS['simple-scored'],
        scoreMin: baseline.scoreMin, scoreMax: baseline.scoreMax,
        allowDecimals: baseline.allowDecimals, scoreAggregation: baseline.scoreAggregation,
        minimumScoreToPublish: baseline.minimumScoreToPublish,
        minimumScoreToPublishValue: baseline.minimumScoreToPublishValue,
        benchmarkEnabled: baseline.benchmarkEnabled, countTowardPOY: baseline.countTowardPOY,
        awardsEnabled: baseline.awardsEnabled,
      })
    } else if (k === 'awards') {
      onChange({ judgingPreset: 'awards-only', ...PRESET_DEFAULTS['awards-only'], awardsEnabled: true, judgingRounds: 1, countTowardPOY: false, benchmarkEnabled: false })
    } else {
      onChange({ judgingPreset: 'member-vote', ...PRESET_DEFAULTS['member-vote'], judgingRounds: 1, countTowardPOY: false, benchmarkEnabled: false, awardsEnabled: false })
    }
  }
  return (
    <Band label="Competition type" subLine="Decides the steps that follow">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
        <OptionCard selected={kind === 'judged'} onClick={() => choose('judged')}
          title="Judged (scored)"
          desc="Judges score every image. Results can feed awards and club standings. Can run a second round of finals." />
        <OptionCard selected={kind === 'awards'} onClick={() => choose('awards')}
          title="Judged (awards only)"
          desc="Judges name placings and honourable mentions, with no scores. Does not count toward standings." />
        <OptionCard selected={kind === 'vote'} onClick={() => choose('vote')}
          unavailable={!CLUB_VOTE_ENABLED} badge={CLUB_VOTE_ENABLED ? undefined : 'Coming soon'}
          title="Club vote"
          desc="Members vote for their favourites. No judges, no scores, and no standings." />
        <OptionCard selected={false} onClick={() => {}} unavailable badge="Coming soon"
          title="Interclub"
          desc="Compete against other Focal Point clubs, with entries from more than one club." />
        <OptionCard selected={false} onClick={() => {}} unavailable badge="Coming soon"
          title="Year-end"
          desc="Members pick a set of their best images from the season's entries for a final judging." />
      </div>
    </Band>
  )
}

// ─── Step 3 — Judging & scoring ───────────────────────────────────────────────

function Step3({ config, onChange, baseline, start }: {
  config: CompetitionConfig; onChange: (p: Partial<CompetitionConfig>) => void
  baseline: CompetitionConfig; start: 'template' | 'scratch'
}) {
  const c = useContext(ThemeCtx)
  const provText   = start === 'template' ? 'From template' : 'Club default'
  const customText = 'Changed for this competition'
  const preset = config.judgingPreset
  const kind = kindOf(preset)
  const showScoring = kind === 'judged'
  const selectedPreset = PRESET_OPTIONS.find(p => p.value === preset) ?? PRESET_OPTIONS[0]

  const scoreCustom     = differs([config.scoreMin, config.scoreMax], [baseline.scoreMin, baseline.scoreMax])
  const namesCustom     = differs(config.blindHideName, baseline.blindHideName)
  const commentsCustom  = differs(config.judgeComments, baseline.judgeComments)
  const minScoreCustom  = differs(config.minimumScoreToPublish, baseline.minimumScoreToPublish)
  const decimalsCustom  = differs(config.allowDecimals, baseline.allowDecimals)
  const exifCustom      = differs(config.blindHideMetadata, baseline.blindHideMetadata)

  const scoreRangeInvalid = config.scoreMin >= config.scoreMax
  const presetRange = PRESET_DEFAULTS[preset]
  const presetOverridesRange = preset !== 'simple-scored' && presetRange?.scoreMax !== undefined &&
    config.scoreMin === presetRange.scoreMin && config.scoreMax === presetRange.scoreMax && scoreCustom

  const minScoreOptions = Array.from({ length: config.scoreMax - 1 }, (_, i) => ({
    value: String(i + 2),
    label: `${i + 2} of ${config.scoreMax}`,
  }))

  return (
    <>
      {kind === 'judged' && (
      <Band label="Scoring style" subLine="Ranked scores or accept/decline">
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ width: 190, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {PRESET_OPTIONS.filter(opt => opt.value === 'simple-scored' || opt.value === 'salon').map(opt => (
              <button key={opt.value} onClick={() => {
                // Ranked scoring has no preset of its own: it uses the club defaults.
                // Other presets bring their own values (e.g. salon uses a 1-5 scale).
                const fromClub: Partial<CompetitionConfig> = opt.value === 'simple-scored' ? {
                  scoreMin: baseline.scoreMin, scoreMax: baseline.scoreMax,
                  allowDecimals: baseline.allowDecimals, scoreAggregation: baseline.scoreAggregation,
                  minimumScoreToPublish: baseline.minimumScoreToPublish,
                  minimumScoreToPublishValue: baseline.minimumScoreToPublishValue,
                } : {}
                onChange({ judgingPreset: opt.value, ...PRESET_DEFAULTS[opt.value], ...fromClub, ...(opt.value === 'awards-only' ? { awardsEnabled: true } : {}) })
              }} style={{
                textAlign: 'left', padding: '9px 12px', borderRadius: 8,
                fontSize: 14, fontFamily: 'inherit', cursor: 'pointer',
                fontWeight: opt.value === preset ? 600 : 400,
                color: opt.value === preset ? c.textPrimary : c.textSecondary,
                background: opt.value === preset ? c.accentChipBg : 'transparent',
                border: opt.value === preset ? `1px solid ${c.accentChipBorder}` : '1px solid transparent',
              }}>{opt.label}</button>
            ))}
          </div>
          <div style={{ flex: 1, background: c.sunken, border: `1px solid ${c.rule}`, borderRadius: 10, padding: '18px 20px' }}>
            <div style={{ fontSize: 14.5, fontWeight: 600, color: c.textPrimary }}>{selectedPreset.label}</div>
            <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.6, color: c.textMuted, maxWidth: '56ch' }}>{selectedPreset.desc}</div>
            <div style={{ marginTop: 12, fontSize: 12.5, color: c.textLabel }}>{selectedPreset.best}</div>
          </div>
        </div>
      </Band>
      )}

      {kind === 'awards' && (
        <Band label="Judging panel" subLine="Who names the awards">
          <Rows>
            <Row label="Number of judges" desc="Judges give out the awards without scoring.">
              <Sel value={String(config.numberOfJudges)}
                onChange={v => onChange({ numberOfJudges: Number(v) })}
                options={JUDGE_COUNT_OPTIONS} width={150} />
            </Row>
            <div>
              <TogRow
                label="Allow half points"
                on={config.allowDecimals}
                onChange={v => onChange({ allowDecimals: v })}
                onDesc="judges can give scores like 7.5."
                offDesc="judges give whole numbers only."
              />
              {decimalsCustom && (
                <div style={{ marginTop: 6 }}>
                  <ProvChip isCustom={decimalsCustom}
                    resetTo={baseline.allowDecimals ? 'on' : 'off'}
                    onReset={() => onChange({ allowDecimals: baseline.allowDecimals })}
                    chipText={provText} customText={customText} />
                </div>
              )}
            </div>

            <div>
              <TogRow
                label="Hide image metadata (EXIF)"
                on={config.blindHideMetadata}
                onChange={v => onChange({ blindHideMetadata: v })}
                onDesc="judges can't see camera settings or capture details."
                offDesc="judges can see camera settings and capture details."
              />
              {exifCustom && (
                <div style={{ marginTop: 6 }}>
                  <ProvChip isCustom={exifCustom}
                    resetTo={baseline.blindHideMetadata ? 'on' : 'off'}
                    onReset={() => onChange({ blindHideMetadata: baseline.blindHideMetadata })}
                    chipText={provText} customText={customText} />
                </div>
              )}
            </div>

            <Row label="Written feedback from judges" desc="Optional notes judges can leave on images.">
              <Sel value={config.judgeComments}
                onChange={v => onChange({ judgeComments: v as JudgeCommentsSetting })}
                options={COMMENT_OPTIONS} width={150} />
            </Row>
            <TogRow label="Hide member names from judges" on={config.blindHideName}
              onChange={v => onChange({ blindHideName: v })}
              onDesc="judges see images only." offDesc="judges see who took each image." />
          </Rows>
        </Band>
      )}

      {kind === 'vote' && (
        <Band label="Voting rules" subLine="Who can vote and how">
          <Rows>
            <Row label="Who can vote" desc="Approved members only; people awaiting approval cannot vote.">
              <Sel value={config.voterEligibility}
                onChange={v => onChange({ voterEligibility: v as CompetitionConfig['voterEligibility'] })}
                options={[{ value: 'active-members', label: 'Active members' }, { value: 'all-members', label: 'All members' }]} width={190} />
            </Row>
            <TogRow label="Block voting for your own image" on={config.selfVoteBlocked}
              onChange={v => onChange({ selfVoteBlocked: v })}
              onDesc="your own images are left off your ballot." offDesc="members may vote for their own images." />
            <Row label="Votes per member" desc="One vote per category. Members can change it until voting closes.">
              <span style={{ fontSize: 13.5, color: c.textBody }}>1 per category</span>
            </Row>
            <TogRow label="Hide names while voting" on={config.blindHideName}
              onChange={v => onChange({ blindHideName: v })}
              onDesc="photographer names are hidden until results are revealed." offDesc="photographer names are visible on the ballot." />
            <Row label="If votes tie" desc="Live tallies are never shown. Results are revealed once voting closes.">
              <Sel value={config.tieHandling}
                onChange={v => onChange({ tieHandling: v as CompetitionConfig['tieHandling'] })}
                options={[{ value: 'show-tied', label: 'Show as tied' }, { value: 'admin-decides', label: 'Admin decides' }, { value: 'reopen-voting', label: 'Reopen voting' }]} width={190} />
            </Row>
          </Rows>
        </Band>
      )}

      {showScoring && (
        <Band label="Judging panel" subLine="Who scores the entries">
          <Rows>
            <Row label="Number of judges"
              desc={config.numberOfJudges === 1
                ? 'One judge scores all images independently.'
                : `${config.numberOfJudges} judges score images independently.`}>
              <Sel value={String(config.numberOfJudges)}
                onChange={v => onChange({ numberOfJudges: Number(v) })}
                options={JUDGE_COUNT_OPTIONS} width={150} />
            </Row>
            <Row label="Judging rounds"
              desc={config.judgingRounds === 2
                ? 'Round 1 scores every image. You then pick the finalists, and judges re-score only those in round 2.'
                : 'Judges score every image once.'}>
              <Sel value={String(config.judgingRounds)}
                onChange={v => onChange({ judgingRounds: Number(v) as 1 | 2 })}
                options={[{ value: '1', label: 'One round' }, { value: '2', label: 'Two rounds (finals)' }]} width={200} />
            </Row>
            {config.judgingRounds === 2 && (
              <Row label="Finalists per category" desc="The top scoring images in each category go through to round 2 (ties all go through).">
                <Stepper value={config.finalistsPerCategory} min={1} onChange={v => onChange({ finalistsPerCategory: v })} />
              </Row>
            )}
            {config.numberOfJudges > 1 && (
              <Row label="How scores combine"
                desc="With more than one judge, each image's final score is worked out from all judges' scores.">
                <Sel value={config.scoreAggregation}
                  onChange={v => onChange({ scoreAggregation: v as CompetitionConfig['scoreAggregation'] })}
                  options={[
                    { value: 'sum',           label: 'Add together' },
                    { value: 'average',       label: 'Average' },
                    { value: 'drop-high-low', label: 'Drop highest & lowest' },
                  ]} width={200} />
              </Row>
            )}
          </Rows>
        </Band>
      )}

      {showScoring && (
        <Band label="Judge experience" subLine="What judges see and enter">
          <Rows>
            <Row label="Score range"
              desc={scoreRangeInvalid
                ? 'The lowest score must be less than the highest score.'
                : `Judges score each entry from ${config.scoreMin} to ${config.scoreMax}.`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Stepper value={config.scoreMin} min={0} max={config.scoreMax - 1}
                  onChange={v => onChange({ scoreMin: v })} />
                <span style={{ fontSize: 13, color: c.textLabel }}>to</span>
                <Stepper value={config.scoreMax} min={config.scoreMin + 1}
                  onChange={v => {
                    const clamped = Math.min(config.minimumScoreToPublishValue || v, v)
                    onChange({ scoreMax: v, minimumScoreToPublishValue: clamped })
                  }} />
              </div>
              {scoreRangeInvalid && (
                <div style={{ fontSize: 12.5, color: c.error }}>Fix the score range before continuing.</div>
              )}
              {presetOverridesRange && (
                <div style={{ fontSize: 12.5, color: c.textLabel }}>
                  The {selectedPreset.label} preset uses a {config.scoreMin}–{config.scoreMax} scale. Your club default is {baseline.scoreMin}–{baseline.scoreMax}.
                </div>
              )}
              <ProvChip isCustom={scoreCustom}
                resetTo={`${baseline.scoreMin}–${baseline.scoreMax}`}
                onReset={() => onChange({ scoreMin: baseline.scoreMin, scoreMax: baseline.scoreMax })}
                chipText={provText} customText={customText} />
            </Row>

            {preset === 'salon' && (
              <Row label="Acceptance score"
                desc={`Images scoring ${config.acceptanceThreshold} or higher (out of ${config.scoreMax}) are accepted into the show; the rest are declined.`}>
                <Stepper value={config.acceptanceThreshold}
                  min={config.scoreMin} max={config.scoreMax}
                  onChange={v => onChange({ acceptanceThreshold: v, acceptanceMethod: 'score-threshold' })} />
              </Row>
            )}

            <div>
              <TogRow
                label="Hide member names during judging"
                on={config.blindHideName}
                onChange={v => onChange({ blindHideName: v })}
                onDesc="images are identified by number only."
                offDesc="judges see the member's name with each image."
              />
              {namesCustom && (
                <div style={{ marginTop: 6 }}>
                  <ProvChip isCustom={namesCustom}
                    resetTo={baseline.blindHideName ? 'on' : 'off'}
                    onReset={() => onChange({ blindHideName: baseline.blindHideName })}
                    chipText={provText} customText={customText} />
                </div>
              )}
            </div>

            <Row label="Written feedback from judges"
              desc={config.judgeComments === 'none' ? 'Judges are not asked to write comments.' :
                config.judgeComments === 'optional' ? 'Judges may add written feedback if they wish.' :
                'Judges must write feedback for each image.'}>
              <Sel value={config.judgeComments}
                onChange={v => onChange({ judgeComments: v as JudgeCommentsSetting })}
                options={COMMENT_OPTIONS} width={150} />
              <ProvChip isCustom={commentsCustom}
                resetTo={baseline.judgeComments}
                onReset={() => onChange({ judgeComments: baseline.judgeComments })}
                chipText={provText} customText={customText} />
            </Row>

            <div>
              <TogRow
                label="Minimum score to publish results"
                on={config.minimumScoreToPublish}
                onChange={v => onChange({ minimumScoreToPublish: v })}
                onDesc="only entries at or above a set score are published."
                offDesc="all entries appear in the published results regardless of their score."
              >
                {config.minimumScoreToPublish && (
                  <ChildRow>
                    <div style={{ fontSize: 14, fontWeight: 500, color: c.textBody }}>Minimum score</div>
                    <div style={{ marginTop: 3, fontSize: 12.5, color: c.textMuted }}>
                      Entries scoring below {config.minimumScoreToPublishValue || 2} are left out of the published results.
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <Sel
                        value={String(config.minimumScoreToPublishValue || 2)}
                        onChange={v => onChange({ minimumScoreToPublishValue: Number(v) })}
                        options={minScoreOptions} width={130}
                      />
                    </div>
                  </ChildRow>
                )}
              </TogRow>
              {minScoreCustom && (
                <div style={{ marginTop: 6 }}>
                  <ProvChip isCustom={minScoreCustom}
                    resetTo={baseline.minimumScoreToPublish ? 'on' : 'off'}
                    onReset={() => onChange({ minimumScoreToPublish: baseline.minimumScoreToPublish, minimumScoreToPublishValue: baseline.minimumScoreToPublishValue })}
                    chipText={provText} customText={customText} />
                </div>
              )}
            </div>
          </Rows>
        </Band>
      )}
    </>
  )
}

// ─── Step 4 — Recognition ─────────────────────────────────────────────────────

function Step4({ config, onChange, baseline, start, benchmarkBands, benchmarkTopScore }: {
  config: CompetitionConfig; onChange: (p: Partial<CompetitionConfig>) => void
  baseline: CompetitionConfig; start: 'template' | 'scratch'; benchmarkBands: string[]; benchmarkTopScore: number
}) {
  const provText   = start === 'template' ? 'From template' : 'Club default'
  const customText = 'Changed for this competition'

  const benchCustom = differs(config.benchmarkEnabled, baseline.benchmarkEnabled)
  const poyCustom   = differs(config.countTowardPOY, baseline.countTowardPOY)

  const preset = config.judgingPreset
  const showStandings = preset === 'simple-scored' || preset === 'salon'
  const kind = kindOf(preset)
  // Bands are fixed score cut-offs. If the top band is above the highest possible score, nothing could reach it.
  const benchBlocked = showStandings && benchmarkTopScore > config.scoreMax
  const awardNames = config.awardTiers.map(t => `${t.label}${(t.fixedCount ?? 1) > 1 ? ` × ${t.fixedCount}` : ''}`)
  const levelSuffix = config.useLevels ? ', given separately in each skill level' : ''

  // Award set REPLACES the award list; confirm first if it was customised.
  const c = useContext(ThemeCtx)
  const [awardSetId, setAwardSetId] = useState<string>(
    () => AWARD_SETS.find(x => matchesAwardSet(config.awardTiers.map(t => t.label), x.id))?.id ?? '',
  )
  const pickAwardSet = (id: string) => {
    const set = AWARD_SETS.find(x => x.id === id)
    if (!set || id === awardSetId) return
    const customised = !matchesAwardSet(config.awardTiers.map(t => t.label), awardSetId)
    if (customised && config.awardTiers.length > 0 &&
        !window.confirm('Replace the current awards with this set?')) return
    setAwardSetId(id)
    onChange({ awardTiers: set.items.map((i, n) => ({ id: `${id}-${n}`, label: i.name, fixedCount: 1 })) })
  }

  return (
    <>
      {kind === 'vote' ? (
        <NotApplicable label="Awards" why="The image with the most votes in each category is the winner. No named awards are given." />
      ) : (
      <Band label="Awards" subLine="Named placings">
        <TogRow
          label="Give awards for this competition"
          on={config.awardsEnabled || preset === 'awards-only'}
          onChange={v => onChange({ awardsEnabled: v })}
          onDesc={`${preset === 'awards-only' ? 'judges give out' : 'judges name placings alongside the scores:'} ${awardNames.join(', ') || 'no awards chosen yet'}${levelSuffix}.`}
          offDesc="images are scored and ranked only, with no placings named."
          locked={preset === 'awards-only'}
          lockedNote={`Always on — awards are the result of this competition. Judges give out: ${awardNames.join(', ') || 'no awards chosen yet'}${levelSuffix}.`}
        >
          {(config.awardsEnabled || preset === 'awards-only') && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, color: c.textLabel, marginBottom: 6 }}>Award set — choosing one replaces the awards shown below</div>
              <Sel
                value={awardSetId}
                onChange={pickAwardSet}
                options={AWARD_SETS.filter(x => x.id !== 'peoples').map(x => ({ value: x.id, label: x.label }))}
                width={300} placeholder="Custom list"
              />
            </div>
          )}
          {(config.awardsEnabled || preset === 'awards-only') && config.awardTiers.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, color: c.textLabel }}>How many of each award are given per category{config.useLevels ? ' (per level)' : ''}</div>
              {config.awardTiers.map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 220 }}><BandChip label={t.label} /></div>
                  <Stepper value={t.fixedCount ?? 1} min={1} max={20}
                    onChange={v => onChange({ awardTiers: config.awardTiers.map(x => x.id === t.id ? { ...x, fixedCount: v } : x) })} />
                </div>
              ))}
            </div>
          )}
        </TogRow>
      </Band>
      )}

      {config.useLevels && (
        <Band label="Skill levels" subLine="On for this competition">
          <div style={{ fontSize: 13.5, color: c.textMuted, lineHeight: 1.6, maxWidth: '56ch' }}>
            Results, awards and standings are worked out separately for each skill level. Judges still score one pool.
          </div>
        </Band>
      )}

      {!showStandings && (
        <NotApplicable label="Standings"
          why={kind === 'vote' ? 'Club votes do not score images, so they do not count toward benchmarks or Photographer of the Year.' : 'Awards-only competitions have no scores, so they do not count toward benchmarks or Photographer of the Year.'} />
      )}

      {showStandings && (
        <Band label="Standings" subLine="Switch on to include this competition in club rankings">
          <Rows>
            <div>
              <TogRow
                label="Benchmark classification"
                on={config.benchmarkEnabled && !benchBlocked}
                locked={benchBlocked}
                lockedNote={`Not available. Your benchmark bands go up to ${benchmarkTopScore}, but this competition scores 1 to ${config.scoreMax}, so no image could reach the top bands. Change the score scale on the Judging step, or the bands in Recognition settings.`}
                onChange={v => onChange({ benchmarkEnabled: v })}
                onDesc="images from this competition will be included in benchmark standings, classified against your club's bands."
                offDesc="images from this competition will NOT be included in benchmark standings."
              >
                {config.benchmarkEnabled && !benchBlocked && benchmarkBands.length > 0 && (
                  <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {benchmarkBands.map(b => <BandChip key={b} label={b} />)}
                  </div>
                )}
              </TogRow>
              {benchCustom && !benchBlocked && (
                <div style={{ marginTop: 8 }}>
                  <ProvChip isCustom={benchCustom}
                    resetTo={baseline.benchmarkEnabled ? 'on' : 'off'}
                    onReset={() => onChange({ benchmarkEnabled: baseline.benchmarkEnabled })}
                    chipText={provText} customText={customText} />
                </div>
              )}
            </div>
            <div>
              <TogRow
                label="Photographer of the Year"
                on={config.countTowardPOY}
                onChange={v => onChange({ countTowardPOY: v })}
                onDesc="images from this competition will be included in Photographer of the Year standings."
                offDesc="images from this competition will NOT be included in Photographer of the Year standings."
              />
              {poyCustom && (
                <div style={{ marginTop: 8 }}>
                  <ProvChip isCustom={poyCustom}
                    resetTo={baseline.countTowardPOY ? 'on' : 'off'}
                    onReset={() => onChange({ countTowardPOY: baseline.countTowardPOY })}
                    chipText={provText} customText={customText} />
                </div>
              )}
            </div>
          </Rows>
        </Band>
      )}
    </>
  )
}

// ─── Step 5 — Review ──────────────────────────────────────────────────────────

function ReviewLine({ primary, secondary }: { primary?: string; secondary?: string }) {
  const c = useContext(ThemeCtx)
  return (
    <div>
      {primary && <div style={{ fontSize: 14.5, color: c.textBody }}>{primary}</div>}
      {secondary && <div style={{ fontSize: 13, color: c.textMuted, marginTop: 2 }}>{secondary}</div>}
    </div>
  )
}

const PRESET_LABEL: Record<JudgingPreset, string> = {
  'simple-scored': 'Ranked scoring', 'salon': 'Accept/decline salon',
  'awards-only': 'Awards only', 'member-vote': 'Member vote', 'end-of-year': 'End of year',
}

type ChangeItem = { label: string; from: string; to: string }
function getChanges(config: CompetitionConfig, baseline: CompetitionConfig, includedCats: string[], baseCats: string[]): ChangeItem[] {
  const items: ChangeItem[] = []
  if (config.maxEntriesPerMember !== baseline.maxEntriesPerMember)
    items.push({ label: 'Entries per member', from: String(baseline.maxEntriesPerMember), to: String(config.maxEntriesPerMember) })
  if (config.maxEntriesPerCategory !== baseline.maxEntriesPerCategory)
    items.push({ label: 'Entries per category', from: String(baseline.maxEntriesPerCategory ?? 1), to: String(config.maxEntriesPerCategory ?? 1) })
  if (differs(includedCats.sort(), baseCats.sort()))
    items.push({ label: 'Categories', from: baseCats.join(', ') || 'none', to: includedCats.join(', ') || 'none' })
  if (config.judgingPreset !== baseline.judgingPreset)
    items.push({ label: 'Judging preset', from: PRESET_LABEL[baseline.judgingPreset], to: PRESET_LABEL[config.judgingPreset] })
  if (config.scoreMax !== baseline.scoreMax)
    items.push({ label: 'Score range', from: `1–${baseline.scoreMax}`, to: `1–${config.scoreMax}` })
  if (config.blindHideName !== baseline.blindHideName)
    items.push({ label: 'Hide member names', from: baseline.blindHideName ? 'On' : 'Off', to: config.blindHideName ? 'On' : 'Off' })
  if (config.minimumScoreToPublish !== baseline.minimumScoreToPublish)
    items.push({ label: 'Minimum score to publish', from: baseline.minimumScoreToPublish ? 'On' : 'Off', to: config.minimumScoreToPublish ? 'On' : 'Off' })
  if (config.allowWithdrawals !== baseline.allowWithdrawals)
    items.push({ label: 'Allow withdrawals', from: baseline.allowWithdrawals ? 'On' : 'Off', to: config.allowWithdrawals ? 'On' : 'Off' })
  if (config.awardsEnabled !== baseline.awardsEnabled)
    items.push({ label: 'Awards', from: baseline.awardsEnabled ? 'On' : 'Off', to: config.awardsEnabled ? 'On' : 'Off' })
  if (config.benchmarkEnabled !== baseline.benchmarkEnabled)
    items.push({ label: 'Benchmark classification', from: baseline.benchmarkEnabled ? 'On' : 'Off', to: config.benchmarkEnabled ? 'On' : 'Off' })
  if (config.countTowardPOY !== baseline.countTowardPOY)
    items.push({ label: 'Photographer of the Year', from: baseline.countTowardPOY ? 'On' : 'Off', to: config.countTowardPOY ? 'On' : 'Off' })
  return items
}

function Step5({ name, config, baseline, includedCats, baseCats, start, selectedTemplate,
  saveTpl, onSaveTpl, tplAction, onTplAction, tplName, onTplName, onStep }: {
  name: string; config: CompetitionConfig; baseline: CompetitionConfig
  includedCats: string[]; baseCats: string[]
  start: 'template' | 'scratch'; selectedTemplate: Template | null
  saveTpl: boolean; onSaveTpl: (v: boolean) => void
  tplAction: 'update' | 'new'; onTplAction: (v: 'update' | 'new') => void
  tplName: string; onTplName: (v: string) => void
  onStep: (s: number) => void
}) {
  const c = useContext(ThemeCtx)
  const changes = getChanges(config, baseline, includedCats, baseCats)
  const hasChanges = changes.length > 0
  const preset = config.judgingPreset
  const showStandings = preset === 'simple-scored' || preset === 'salon'

  const catLine = includedCats.length === 1 ? '1 category' : `${includedCats.length} categories`
  const limitsLine = `${config.maxEntriesPerMember} images total, ${config.maxEntriesPerCategory ?? 1} max per category`
  const kind = kindOf(preset)
  const judgesPart = `${config.numberOfJudges} judge${config.numberOfJudges !== 1 ? 's' : ''}`
  const judgingLine = kind === 'vote' ? 'Club vote · one vote per member per category'
    : kind === 'awards' ? `Judged (awards only) · ${judgesPart}`
    : `Judged (${PRESET_LABEL[preset].toLowerCase()}) · ${judgesPart} · scale of 1 to ${config.scoreMax}${config.judgingRounds === 2 ? ' · two rounds' : ''}`
  const judgeExpLine = kind === 'vote' ? [
    config.voterEligibility === 'all-members' ? 'All members vote' : 'Active members vote',
    config.selfVoteBlocked ? 'no self-voting' : 'self-voting allowed',
    config.blindHideName ? 'names hidden' : 'names visible',
  ].join(' · ') : [
    config.blindHideName ? 'Member names hidden' : 'Member names visible',
    config.judgeComments === 'none' ? 'no written feedback' : `written feedback ${config.judgeComments}`,
    config.minimumScoreToPublish ? `minimum score ${config.minimumScoreToPublishValue}` : 'all entries published',
  ].join(' · ')

  const recParts: string[] = []
  if (!config.awardsEnabled && preset !== 'awards-only') recParts.push('No awards')
  if (config.awardsEnabled || preset === 'awards-only') recParts.push('Awards given')
  if (showStandings && config.benchmarkEnabled) recParts.push('Benchmark classification')
  if (showStandings && config.countTowardPOY) recParts.push('Current season POY standings')
  if (config.useLevels) recParts.push('Per skill level')
  if (kind === 'vote') { recParts.length = 0; recParts.push('Winner = most votes', 'Standings not applicable') }
  else if (!showStandings) recParts.push('Standings not applicable')
  const recLine = recParts.join(' · ') || 'No recognition settings'

  const sourceLabel = start === 'template' && selectedTemplate
    ? `the ${selectedTemplate.name} template`
    : 'your club defaults'

  const showReuse = start === 'scratch' || (start === 'template' && hasChanges)
  const showUpdateCard = start === 'template' && hasChanges && saveTpl
  const showNameInput  = saveTpl && (start === 'scratch' || tplAction === 'new')

  const editLinkStyle: React.CSSProperties = {
    fontSize: 12.5, color: c.link, background: 'none', border: 'none',
    cursor: 'pointer', padding: 0, fontFamily: 'inherit', textDecoration: 'none',
  }

  return (
    <>
      <Band label="Entries" gutterExtra={
        <button onClick={() => onStep(3)} style={{ ...editLinkStyle, marginTop: 6 }}>Edit step 3</button>
      }>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ReviewLine primary={`${catLine}: ${includedCats.join(', ') || 'none selected'}`} />
          <ReviewLine primary={limitsLine} />
        </div>
      </Band>

      <Band label={kind === 'vote' ? 'Voting' : 'Judging'} gutterExtra={
        <button onClick={() => onStep(4)} style={{ ...editLinkStyle, marginTop: 6 }}>Edit step 4</button>
      }>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ReviewLine primary={judgingLine} />
          <ReviewLine primary={judgeExpLine} />
        </div>
      </Band>

      <Band label="Recognition" gutterExtra={
        <button onClick={() => onStep(5)} style={{ ...editLinkStyle, marginTop: 6 }}>Edit step 5</button>
      }>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <ReviewLine primary={recLine} />
          {showStandings && (config.benchmarkEnabled || config.countTowardPOY) && (
            <ReviewLine secondary={
              start === 'template' && !differs(config.benchmarkEnabled, baseline.benchmarkEnabled) && !differs(config.countTowardPOY, baseline.countTowardPOY)
                ? `Carried over from ${selectedTemplate?.name ?? 'the template'}.`
                : start === 'scratch' ? 'Standard for new competitions.' : 'Adjusted for this competition.'
            } />
          )}
        </div>
      </Band>

      {hasChanges && (
        <Band label="Changes" subLine={`${changes.length} setting${changes.length !== 1 ? 's' : ''} differ`}>
          <div>
            <div style={{ fontSize: 13, color: c.textMuted, maxWidth: '64ch', marginBottom: 12 }}>
              Compared with {sourceLabel} this competition was built from.
            </div>
            <div style={{ borderRadius: 10, overflow: 'hidden', border: `1px solid ${c.rule}` }}>
              {changes.map((ch, i) => (
                <div key={i} style={{
                  background: c.sunken, padding: '11px 16px',
                  borderTop: i > 0 ? `1px solid ${c.ruleSoft}` : 'none',
                  display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'baseline',
                }}>
                  <span style={{ fontSize: 13.5, color: c.textBody }}>{ch.label}</span>
                  <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 13, color: c.dimDesc, textDecoration: 'line-through' }}>{ch.from}</span>
                    <span style={{ fontSize: 11, color: c.textLabel }}>→</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: c.changeHighlight }}>{ch.to}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Band>
      )}

      {showReuse && (
        <Band label="Reuse" subLine="Optional">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <TogRow
              label={start === 'template' ? 'Keep these changes for next time' : 'Save these settings as a template'}
              on={saveTpl}
              onChange={onSaveTpl}
              onDesc={start === 'template' ? "you'll choose whether to update the template or save a new one." : 'this configuration is saved so you can reuse it next time.'}
              offDesc="these settings apply to this competition only."
            />
            {showUpdateCard && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <OptionCard
                  selected={tplAction === 'update'}
                  onClick={() => onTplAction('update')}
                  title="Update the template"
                  desc={`Applies these ${changes.length} change${changes.length !== 1 ? 's' : ''} to ${selectedTemplate?.name ?? 'the template'}.`}
                />
                <OptionCard
                  selected={tplAction === 'new'}
                  onClick={() => onTplAction('new')}
                  title="Save as a new template"
                  desc="Leaves the original untouched."
                />
              </div>
            )}
            {showNameInput && (
              <TextInput
                value={tplName}
                onChange={onTplName}
                placeholder={start === 'template' ? 'New template name' : 'Template name — e.g. Monthly Scored Competition'}
                maxWidth={420}
              />
            )}
          </div>
        </Band>
      )}
    </>
  )
}

// ─── Step 6 — Schedule ────────────────────────────────────────────────────────

export type TimelineOffsets = {
  submissionDays:  number   // how long submissions stay open
  gapAfterSub:     number   // submissions close -> judging opens
  judgingDays:     number   // judging window length
  gapAfterJudging: number   // judging closes -> results date
}

// Defaults give: opens 28 days before results, closes 14 days later, judging opens
// 2 days after that and runs 10 days, results presented 2 days after judging closes.
const DEFAULT_OFFSETS: TimelineOffsets = { submissionDays: 14, gapAfterSub: 2, judgingDays: 10, gapAfterJudging: 2 }

/** Work backwards from the results date. Every date is an exact whole-day offset. */
function timelineFrom(results: string, o: TimelineOffsets) {
  const judgingClose = addDays(results, -o.gapAfterJudging)
  const judgingOpen  = addDays(judgingClose, -o.judgingDays)
  const subClose     = addDays(judgingOpen, -o.gapAfterSub)
  const subOpen      = addDays(subClose, -o.submissionDays)
  return { subOpen, subClose, jugOpen: judgingOpen, jugClose: judgingClose }
}

const AUDIENCE_OPTIONS = [
  { value: 'members-only',    label: 'Members only'               },
  { value: 'public',          label: 'Public'                     },
  { value: 'members-first',   label: 'Members first, then public' },
]

const SCORE_PUBLISH_OPTIONS = [
  { value: 'event-end',     label: 'When the event ends'  },
  { value: 'judging-close', label: 'After judging closes' },
  { value: 'specific-time', label: 'At a specific time'   },
]

function Step6({ subOpen, onSubOpen, subClose, onSubClose, jugOpen, onJugOpen, jugClose, onJugClose,
  twoRounds, r2Open, onR2Open, r2Close, onR2Close,
  judgeIds, onJudgeIds, meeting, onMeeting, eventDate, onEventDate, eventTime, onEventTime,
  eventVenue, onEventVenue, meetingLocations, audience, onAudience,
  scorePublishTiming, onScorePublishTiming, members, numberOfJudges, isVote, offsets, onOffsets }: {
  subOpen: string; onSubOpen: (v: string) => void
  subClose: string; onSubClose: (v: string) => void
  jugOpen: string; onJugOpen: (v: string) => void
  jugClose: string; onJugClose: (v: string) => void
  twoRounds: boolean
  r2Open: string; onR2Open: (v: string) => void
  r2Close: string; onR2Close: (v: string) => void
  judgeIds: string[]; onJudgeIds: (ids: string[]) => void
  meeting: boolean; onMeeting: (v: boolean) => void
  eventDate: string; onEventDate: (v: string) => void
  eventTime: string; onEventTime: (v: string) => void
  eventVenue: string; onEventVenue: (v: string) => void
  meetingLocations: string[]; audience: string; onAudience: (v: string) => void
  scorePublishTiming: string; onScorePublishTiming: (v: string) => void
  members: { id: string; name: string }[]
  numberOfJudges: number
  isVote: boolean
  offsets: TimelineOffsets; onOffsets: (o: Partial<TimelineOffsets>) => void
}) {
  const c = useContext(ThemeCtx)
  const [showTiming, setShowTiming] = useState(false)
  const orderProblem = (() => {
    if (subOpen && subClose && subClose < subOpen) return 'Submissions close before they open.'
    if (subClose && jugOpen && jugOpen < subClose) return 'Judging opens before submissions close.'
    if (jugOpen && jugClose && jugClose < jugOpen) return 'Judging closes before it opens.'
    if (twoRounds && r2Open && jugClose && r2Open <= jugClose) return 'Round 2 must open after round 1 closes.'
    if (twoRounds && r2Open && r2Close && r2Close < r2Open) return 'Round 2 closes before it opens.'
    if (jugClose && eventDate && eventDate < jugClose) return 'The results date is before judging closes.'
    return ''
  })()
  // Dates that fall before today. Picking a near-future results date can push the whole timeline into the past.
  const todayStr = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}` })()
  const pastProblem = (() => {
    if (subClose && subClose < todayStr)
      return `Not enough time: with these lead times, submissions would have closed on ${fmtDate(subClose)}, which is already past. Choose a later results date, or shorten the periods under Timing.`
    if (jugClose && jugClose < todayStr)
      return `Not enough time: judging would have closed on ${fmtDate(jugClose)}, which is already past. Choose a later results date, or shorten the periods under Timing.`
    if (subOpen && subOpen < todayStr)
      return `Submissions would have opened on ${fmtDate(subOpen)}, which is already past. They will open as soon as you publish. Choose a later results date if you want them to open on a set day.`
    return ''
  })()
  const pastIsError = !!pastProblem && pastProblem.startsWith('Not enough time')
  const setJudgeAt = (i: number, id: string) => {
    const next = [...judgeIds]
    next[i] = id
    onJudgeIds(next)
  }
  const assignedIds = judgeIds.filter(Boolean)
  const [addedJudges, setAddedJudges] = useState<{ id: string; name: string }[]>([])
  const allJudges = [...members, ...addedJudges]
  const [addFor, setAddFor] = useState<number | null>(null)
  const [jf, setJf] = useState({ first: '', last: '', email: '' })
  const [jBusy, setJBusy] = useState(false)
  const [jErr, setJErr] = useState('')
  async function submitNewJudge() {
    if (addFor === null) return
    if (!jf.first.trim() || !jf.email.trim()) { setJErr('First name and email are required.'); return }
    setJBusy(true); setJErr('')
    try {
      const row = await saveJudge({ first_name: jf.first.trim(), last_name: jf.last.trim(), email: jf.email.trim(), phone: null, website: null })
      const name = [row.first_name, row.last_name].filter(Boolean).join(' ')
      setAddedJudges(prev => [...prev, { id: row.id, name }])
      setJudgeAt(addFor, row.id)
      setAddFor(null); setJf({ first: '', last: '', email: '' })
    } catch (e) {
      setJErr(e instanceof Error ? e.message : 'Could not add judge.')
    }
    setJBusy(false)
  }
  const venueOptions = meetingLocations.map(v => ({ value: v, label: v }))

  const daysBetween = (a: string, b: string) => {
    if (!a || !b) return 0
    return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000))
  }
  const subDays = daysBetween(subOpen, subClose)
  const jugDays = daysBetween(jugOpen, jugClose)
  const [liveNight, setLiveNight] = useState(false)
  // Live night: the judging window is the event day (judging only opens when a window start date passes).
  useEffect(() => {
    if (!liveNight) return
    onJugOpen(eventDate); onJugClose(eventDate)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveNight, eventDate])

  const scorePublishHint = (() => {
    if (scorePublishTiming === 'event-end' && eventDate && eventTime)
      return `${fmtDate(eventDate)}, after ${fmtTime(eventTime)}`
    if (scorePublishTiming === 'judging-close' && jugClose)
      return `After ${fmtDate(jugClose)}`
    return ''
  })()

  return (
    <>
      <Band label="Results date" subLine="Start here — other dates follow from it">
        <Rows>
          <Row label={meeting ? 'Results presented on' : 'Results published on'}
            desc="Pick the date results go out. Submission and judging dates below are filled in by working backwards from it, and you can still change any of them.">
            <DateInput value={eventDate} onChange={onEventDate} />
            <button type="button" onClick={() => setShowTiming(v => !v)} style={{
              border: 'none', background: 'transparent', padding: 0, cursor: 'pointer',
              fontFamily: 'inherit', fontSize: 13, color: c.link, textAlign: 'left',
            }}>
              {showTiming ? 'Hide timing' : 'Adjust timing'} {showTiming ? '▲' : '▼'}
            </button>
          </Row>
          {showTiming && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {([
                ['submissionDays',  'Submissions stay open for',                  'days'],
                ['gapAfterSub',     'Judging opens after submissions close',       'days'],
                ['judgingDays',     'Judging window lasts',                        'days'],
                ['gapAfterJudging', 'Results presented after judging closes',      'days'],
              ] as [keyof TimelineOffsets, string, string][]).map(([key, label, unit]) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 280, fontSize: 14, color: c.textBody }}>{label}</div>
                  <Stepper value={offsets[key]} min={key === 'submissionDays' || key === 'judgingDays' ? 1 : 0}
                    onChange={v => onOffsets({ [key]: v })} />
                  <span style={{ fontSize: 13, color: c.textLabel }}>{unit}</span>
                </div>
              ))}
              <div style={{ fontSize: 12.5, color: c.textLabel }}>
                Submissions open {offsets.submissionDays + offsets.gapAfterSub + offsets.judgingDays + offsets.gapAfterJudging} days before the results date.
              </div>
            </div>
          )}
        </Rows>
      </Band>

      <Band label="Submissions" subLine="Shown on the club calendar">
        <Rows>
          <Row label="Submission window" desc="When members can upload. Visible on the calendar once the competition is published.">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <DateInput value={subOpen} onChange={onSubOpen} />
              <span style={{ fontSize: 13, color: c.textLabel }}>→</span>
              <DateInput value={subClose} onChange={onSubClose} />
            </div>
            {subDays > 0 && <div style={{ fontSize: 11.5, color: c.textLabel }}>{subDays} days open</div>}
          </Row>
          {orderProblem && <div style={{ fontSize: 14, color: c.error }}>{orderProblem}</div>}
          {!orderProblem && pastProblem && (
            <div role="alert" style={{ fontSize: 14, lineHeight: 1.5, color: pastIsError ? c.error : '#6B5000',
              background: pastIsError ? 'rgba(211,47,47,0.07)' : '#FFFBE6', border: `1px solid ${pastIsError ? c.error : '#A67C00'}`,
              borderRadius: 8, padding: '10px 14px' }}>
              {pastProblem}
            </div>
          )}
        </Rows>
      </Band>

      <Band label={isVote ? 'Voting' : 'Judging'} subLine="Internal — not shown to members">
        <Rows>
          {!isVote && Array.from({ length: Math.max(1, numberOfJudges) }).map((_, i) => {
            const available = allJudges.filter(m => m.id === judgeIds[i] || !assignedIds.includes(m.id))
            return (
              <Row key={i} label={numberOfJudges > 1 ? `Judge ${i + 1}` : 'Judge'}
                desc="Can be assigned later — required before the judging window opens.">
                <Sel
                  value={judgeIds[i] ?? ''}
                  onChange={id => setJudgeAt(i, id)}
                  options={available.map(m => ({ value: m.id, label: m.name }))}
                  placeholder="Select a judge…"
                  width={200}
                  addLabel="+ Add new judge…"
                  onAdd={() => { setJErr(''); setAddFor(i) }}
                />
              </Row>
            )
          })}
          {!isVote && (
            <Row label="Scored live at event" desc={eventDate ? 'Judging opens and closes on the event date, so judges score at the meeting.' : 'Set the meeting date below: judging opens and closes on that day.'}>
              <Switch
                size="small" checked={liveNight} slotProps={{ input: { 'aria-label': 'Scored live at event' } }}
                onChange={e => setLiveNight(e.target.checked)}
              />
            </Row>
          )}
          {!liveNight && (
          <Row label={isVote ? 'Voting window' : 'Judging window'} desc={isVote ? 'Members vote between these dates; results are revealed after it closes.' : 'Starts after submissions close; these dates stay internal.'}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <DateInput value={jugOpen} onChange={onJugOpen} />
              <span style={{ fontSize: 13, color: c.textLabel }}>→</span>
              <DateInput value={jugClose} onChange={onJugClose} />
            </div>
            {jugDays > 0 && <div style={{ fontSize: 11.5, color: c.textLabel }}>{jugDays} days to judge</div>}
          </Row>
          )}
          {twoRounds && !liveNight && (
            <Row label="Round 2 window" desc="Round 1 closes on the judging end date. Finalists are chosen automatically, judges and admins are emailed, and round 2 opens on the start date below (leave blank to open straight away).">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <DateInput value={r2Open} onChange={onR2Open} />
                <span style={{ fontSize: 13, color: c.textLabel }}>→</span>
                <DateInput value={r2Close} onChange={onR2Close} />
              </div>
            </Row>
          )}
        </Rows>
      </Band>

      <Band label="Results" subLine="How and when they go out">
        <Rows>
          <TogRow
            label="Announce at a meeting or event"
            on={meeting}
            onChange={onMeeting}
            onDesc="results are revealed at a set time and place, then published."
            offDesc="there is no reveal event — results publish on their own."
          >
            {meeting && (
              <ChildRow>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: c.textBody }}>Event time</div>
                    <div style={{ marginTop: 3, fontSize: 12.5, color: c.textMuted }}>
                      {eventDate ? `On ${fmtDate(eventDate)}. Members see this on the club calendar.` : 'Set the results date above. Members see this on the club calendar.'}
                    </div>
                    <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="time"
                        value={eventTime}
                        onChange={e => onEventTime(e.target.value)}
                        onClick={openPicker}
                        style={{
                          background: c.inputBg, border: `1px solid ${c.inputBorder}`,
                          borderRadius: 9, padding: '8px 12px', fontSize: 14, width: 120,
                          color: c.textPrimary, colorScheme: 'light', fontFamily: 'inherit',
                        }}
                      />
                    </div>
                  </div>
                  {venueOptions.length > 0 && (
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: c.textBody }}>Event location</div>
                      <div style={{ marginTop: 3, fontSize: 12.5, color: c.textMuted }}>Where the results are announced.</div>
                      <div style={{ marginTop: 10 }}>
                        <Sel value={eventVenue} onChange={onEventVenue}
                          options={venueOptions} placeholder="Select a venue…" width={220} />
                      </div>
                    </div>
                  )}
                </div>
              </ChildRow>
            )}
          </TogRow>

          <Row
            label="Scores are published"
            desc={meeting
              ? 'Scores appear on the website and in member profiles once the event is over.'
              : 'Scores appear on the website and in member profiles at this time.'}
          >
            {meeting ? (
              <>
                <Sel
                  value={scorePublishTiming}
                  onChange={onScorePublishTiming}
                  options={SCORE_PUBLISH_OPTIONS}
                  width={220}
                />
                {scorePublishHint && (
                  <div style={{ fontSize: 12.5, color: c.textLabel }}>{scorePublishHint}</div>
                )}
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="time"
                  value={eventTime}
                  onChange={e => onEventTime(e.target.value)}
                  onClick={openPicker}
                  style={{
                    background: c.inputBg, border: `1px solid ${c.inputBorder}`,
                    borderRadius: 9, padding: '8px 12px', fontSize: 14, width: 120,
                    color: c.textPrimary, colorScheme: 'light', fontFamily: 'inherit',
                  }}
                />
              </div>
            )}
          </Row>

          <Row label="Who can see results" desc="Signed-in members only — results are not public.">
            <Sel value={audience} onChange={onAudience} options={AUDIENCE_OPTIONS} width={220} />
            <ProvChip isCustom={false} chipText="Club default" resetTo="" onReset={() => {}} />
          </Row>
        </Rows>
      </Band>

      {(subOpen || jugOpen) && (
        <div style={{ padding: '0 32px 26px' }}>
          <div style={{
            background: c.sunken, border: `1px solid ${c.rule}`,
            borderRadius: 10, padding: '18px 22px 20px',
          }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: c.textLabel, marginBottom: 16 }}>
              Timeline
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: `${Math.max(subDays, 1)}fr 2fr ${Math.max(jugDays, 1)}fr auto`,
              alignItems: 'end', columnGap: 0,
            }}>
              <div style={{ paddingRight: 10 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: c.textOnChip }}>Open for entries</div>
                <div style={{ marginTop: 3, fontSize: 12.5, color: c.textSecondary, fontVariantNumeric: 'tabular-nums' }}>
                  {subOpen && subClose ? `${fmtDate(subOpen)} – ${fmtDate(subClose)}${subDays > 0 ? ` · ${subDays} days` : ''}` : '—'}
                </div>
                <div style={{ marginTop: 8, height: 8, borderRadius: 4, background: c.accent, border: `1px solid ${c.accentBorder}` }} />
              </div>
              <div style={{ padding: '0 4px', textAlign: 'center' }}>
                <div style={{ fontSize: 12.5, color: c.textFaint, marginBottom: 3 }}>
                  {jugOpen && subClose ? `${daysBetween(subClose, jugOpen)} d` : ''}
                </div>
                <div style={{ height: 8, borderTop: `1px dashed ${c.borderSubtle}`, borderBottom: `1px dashed ${c.borderSubtle}` }} />
              </div>
              <div style={{ padding: '0 10px' }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: c.textOnChip }}>Judging</div>
                <div style={{ marginTop: 3, fontSize: 12.5, color: c.textSecondary, fontVariantNumeric: 'tabular-nums' }}>
                  {jugOpen && jugClose ? `${fmtDate(jugOpen)} – ${fmtDate(jugClose)}${jugDays > 0 ? ` · ${jugDays} days` : ''}` : '—'}
                </div>
                <div style={{ marginTop: 8, height: 8, borderRadius: 4, background: c.stepDone, border: `1px solid ${c.stepDoneBorder}` }} />
              </div>
              <div style={{ minWidth: 112, textAlign: 'center', paddingLeft: 10 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: c.textPrimary }}>
                  {meeting ? 'Announced' : 'Published'}
                </div>
                <div style={{ marginTop: 3, fontSize: 12.5, color: c.textSecondary }}>
                  {meeting && eventDate ? `${fmtDate(eventDate)}, ${fmtTime(eventTime)}` : '—'}
                </div>
                <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>
                  <div style={{
                    width: 14, height: 14, borderRadius: '50%',
                    background: c.stepCurrent, boxShadow: c.stepCurrentGlow,
                  }} />
                </div>
              </div>
            </div>
            <div style={{ marginTop: 18, fontSize: 12.5, color: c.textLabel, lineHeight: 1.5 }}>
              {meeting
                ? 'Members see the submission window and the event on the club calendar; judging dates stay internal.'
                : 'Members see the submission window on the club calendar; judging dates stay internal.'}
            </div>
          </div>
        </div>
      )}
      <Dialog open={addFor !== null} onClose={() => setAddFor(null)} maxWidth="xs" fullWidth>
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 18, fontWeight: 600 }}>Add a judge</div>
          <TextField size="small" label="First name" value={jf.first} autoFocus onChange={e => setJf({ ...jf, first: e.target.value })} />
          <TextField size="small" label="Last name" value={jf.last} onChange={e => setJf({ ...jf, last: e.target.value })} />
          <TextField size="small" label="Email" type="email" value={jf.email} onChange={e => setJf({ ...jf, email: e.target.value })} />
          {jErr && <div style={{ fontSize: 14, color: c.error }}>{jErr}</div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="outlined" color="secondary" onClick={() => setAddFor(null)} disabled={jBusy}>Cancel</Button>
            <Button variant="contained" onClick={submitNewJudge} disabled={jBusy}>{jBusy ? 'Adding…' : 'Add judge'}</Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function CreateCompetitionWizard({
  open, onClose, templates, members, meetingLocations,
  clubCategories = [], clubDefaults = {}, defaultAudience = 'members-only', benchmarkBands, clubSlug, levelsEnabled = false, benchmarkTopScore,
}: {
  open:             boolean
  onClose:          () => void
  templates:        Template[]
  members:          { id: string; name: string }[]
  meetingLocations: string[]
  clubCategories?:  string[]
  clubDefaults?:    Partial<CompetitionConfig>
  defaultAudience?: 'members-only' | 'members-first' | 'public'
  benchmarkBands?:  string[]
  benchmarkTopScore?: number
  clubSlug:         string
  levelsEnabled?:   boolean
}) {
  const router = useRouter()
  const [saving, startSaving] = useTransition()
  const C = C_LIGHT
  const scrollRef = useRef<HTMLDivElement>(null)

  // ── Step ──
  const [step, setStep] = useState(1)
  // Each step starts at the top (the scroll position otherwise carries over from the previous step)
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }) }, [step, open])
  const [completedSteps, setCompletedSteps] = useState<number[]>([])

  // ── Step 1: Basics ──
  const [name,          setName]          = useState('')
  const [showFriendly,  setShowFriendly]  = useState(false)
  const [friendlyName,  setFriendlyName]  = useState('')
  const [start, setStart]                 = useState<'template' | 'scratch'>(templates.length > 0 ? 'template' : 'scratch')
  const [selectedTplId, setSelectedTplId] = useState<string | null>(templates[0]?.id ?? null)

  // ── Config + baseline (steps 2–4) ──
  const baseClub: CompetitionConfig = { ...defaultConfig, ...clubDefaults }
  const [config,   setConfig]   = useState<CompetitionConfig>(() => {
    const tpl = templates.find(t => t.id === templates[0]?.id)
    return tpl ? { ...baseClub, ...tpl.config } : baseClub
  })
  const [baseline,  setBaseline]  = useState<CompetitionConfig>(() => {
    const tpl = templates.find(t => t.id === templates[0]?.id)
    return tpl ? { ...baseClub, ...tpl.config } : baseClub
  })
  const [includedCats, setIncludedCats] = useState<string[]>(
    () => templates[0]?.config.categories ?? clubCategories
  )
  const [baseCats, setBaseCats] = useState<string[]>(
    () => templates[0]?.config.categories ?? clubCategories
  )

  // ── Step 6: Schedule ──
  const [subOpen,            setSubOpen]            = useState('')
  const [subClose,           setSubClose]           = useState('')
  const [jugOpen,            setJugOpen]            = useState('')
  const [jugClose,           setJugClose]           = useState('')
  const [r2Open,             setR2Open]             = useState('')
  const [r2Close,            setR2Close]            = useState('')
  const [judgeIds,           setJudgeIds]           = useState<string[]>([])
  const [meeting,            setMeeting]            = useState(true)
  const [eventDate,          setEventDate]          = useState('')
  const [eventTime,          setEventTime]          = useState('19:00')
  const [eventVenue,         setEventVenue]         = useState('')
  const [audience,           setAudience]           = useState<string>(defaultAudience)
  const [scorePublishTiming, setScorePublishTiming] = useState('event-end')

  const [offsets, setOffsets] = useState<TimelineOffsets>(DEFAULT_OFFSETS)

  const applyTimeline = (results: string, o: TimelineOffsets) => {
    if (!results) return
    const t = timelineFrom(results, o)
    setSubOpen(t.subOpen); setSubClose(t.subClose); setJugOpen(t.jugOpen); setJugClose(t.jugClose)
  }
  const handleResultsDateChange = (date: string) => {
    setEventDate(date)
    applyTimeline(date, offsets)
  }
  const handleOffsetsChange = (patch: Partial<TimelineOffsets>) => {
    const next = { ...offsets, ...patch }
    setOffsets(next)
    applyTimeline(eventDate, next)
  }

  // ── Step 5: Reuse ──
  const [saveTpl,    setSaveTpl]    = useState(true)
  const [tplAction,  setTplAction]  = useState<'update' | 'new'>('new')
  const [tplName,    setTplName]    = useState('')

  // ── Errors ──
  const [nameError, setNameError] = useState('')

  const onChange = (partial: Partial<CompetitionConfig>) =>
    setConfig(prev => ({ ...prev, ...partial }))

  const handleSelectTemplate = (id: string | null) => {
    setSelectedTplId(id)
    if (id) {
      const tpl = templates.find(t => t.id === id)
      if (tpl) {
        const seeded = { ...baseClub, ...tpl.config }
        setConfig(seeded)
        setBaseline({ ...seeded })
        setIncludedCats(tpl.config.categories ?? clubCategories)
        setBaseCats(tpl.config.categories ?? clubCategories)
      }
    }
  }

  const handleStart = (newStart: 'template' | 'scratch') => {
    setStart(newStart)
    if (newStart === 'scratch') {
      setConfig(baseClub)
      setBaseline({ ...baseClub })
      setIncludedCats([...clubCategories])
      setBaseCats([...clubCategories])
      setSelectedTplId(null)
    } else {
      const id = selectedTplId ?? templates[0]?.id ?? null
      handleSelectTemplate(id)
    }
  }

  // Each time the wizard opens, start from the right option: a template when the club has
  // any, otherwise scratch (state above was initialised before templates may have loaded).
  useEffect(() => {
    if (!open) return
    const first = templates[0]
    const seeded = first ? { ...baseClub, ...first.config } : baseClub
    setStart(first ? 'template' : 'scratch')
    setSelectedTplId(first?.id ?? null)
    setConfig(seeded); setBaseline({ ...seeded })
    setIncludedCats(first?.config.categories ?? clubCategories)
    setBaseCats(first?.config.categories ?? clubCategories)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, templates.length])

  const handleClose = () => {
    setStep(1); setCompletedSteps([])
    setName(''); setShowFriendly(false); setFriendlyName('')
    setStart(templates.length > 0 ? 'template' : 'scratch')
    const firstTpl = templates[0]
    setSelectedTplId(firstTpl?.id ?? null)
    const seeded = firstTpl ? { ...baseClub, ...firstTpl.config } : baseClub
    setConfig(seeded); setBaseline({ ...seeded })
    setIncludedCats(firstTpl?.config.categories ?? clubCategories)
    setBaseCats(firstTpl?.config.categories ?? clubCategories)
    setSubOpen(''); setSubClose(''); setJugOpen(''); setJugClose('')
    setJudgeIds([]); setMeeting(true)
    setEventDate(''); setEventTime('19:00'); setEventVenue(''); setAudience(defaultAudience)
    setOffsets(DEFAULT_OFFSETS)
    setScorePublishTiming('event-end')
    setSaveTpl(true); setTplAction('new'); setTplName('')
    setNameError('')
    onClose()
  }

  const goTo = (s: number) => {
    if (completedSteps.includes(s) || s === step || s <= step + 1) setStep(s)
  }

  const goNext = () => {
    if (step === 1 && !name.trim()) { setNameError('Competition name is required'); return }
    if (step === 4 && kindOf(config.judgingPreset) === 'judged' && config.scoreMin >= config.scoreMax) return
    setNameError('')
    setCompletedSteps(prev => prev.includes(step) ? prev : [...prev, step])
    setStep(s => Math.min(s + 1, 7))
  }

  const handleSave = (status: 'draft' | 'open') => {
    if (!name.trim()) { setStep(1); setNameError('Competition name is required'); return }
    if (kindOf(config.judgingPreset) === 'judged' && config.scoreMin >= config.scoreMax) { setStep(4); return }
    startSaving(async () => {
      try {
        const schedulePayload: CompetitionSchedule = {
          ...defaultSchedule,
          instanceName:         name.trim(),
          calendarTitle:        friendlyName.trim(),
          submissionsOpenDate:  subOpen,
          submissionsCloseDate: subClose,
          judgingOpenDate:      jugOpen,
          judgingCloseDate:     jugClose,
          round2OpenDate:       config.judgingRounds === 2 ? r2Open : '',
          round2CloseDate:      config.judgingRounds === 2 ? r2Close : '',
          judgeIds:             judgeIds.filter(Boolean),
          resultsRevealMode:    meeting ? 'meeting' : 'auto-publish',
          eventDate:            meeting ? eventDate : '',
          eventTime:            meeting ? eventTime : '19:00',
          eventLocationVenue:   meeting ? eventVenue : '',
          eventLocationMode:    meeting && eventVenue ? 'in-person' : 'not-confirmed',
          publishAutoDate:      meeting ? '' : eventDate,
          publishAutoTime:      meeting ? '20:00' : eventTime,
          publicVisibility:     audience === 'public' ? 'public-same-time'
                              : audience === 'members-first' ? 'members-first' : 'members-only',
        }
        const configPayload: CompetitionConfig = {
          ...config,
          categories: includedCats,
          competitionType: 'digital',
          benchmarkEnabled: config.benchmarkEnabled && !((benchmarkTopScore ?? STARTER_TOP_SCORE) > config.scoreMax),
        }
        await createCompetitionFromSchedule({ config: configPayload, schedule: schedulePayload, competitionType: 'digital', status })

        if (saveTpl && tplName.trim()) {
          try { await saveTemplate(tplName.trim(), configPayload) } catch { /* best-effort */ }
        }

        handleClose()
        router.refresh()
      } catch (err) {
        console.error('createCompetition failed:', err)
      }
    })
  }

  const selectedTemplate = templates.find(t => t.id === selectedTplId) ?? null
  const STEPS = 7

  const stepTitle = ['Basics', 'Competition type', 'Entries & submissions', kindOf(config.judgingPreset) === 'vote' ? 'Voting' : 'Judging & scoring', 'Recognition', 'Review', 'Schedule'][step - 1]
  const stepBlurb = [
    'Name this competition and pick where its settings come from.',
    'Pick how this competition is decided. It shapes the steps that follow.',
    'What members may enter, and what counts as a valid image.',
    kindOf(config.judgingPreset) === 'vote' ? 'Who can vote and how votes are counted.' : 'How entries are scored, and what the judges see.',
    'What this competition feeds once results are published.',
    'Check the setup before you set dates.',
    'Set the dates, the judge, and how results reach members.',
  ][step - 1]

  // ── Footer strip computed from current step ────────────────────────────────────────────
  const footerForStep = (() => {
    if (step === 3) {
      const perMemberCustom = differs(config.maxEntriesPerMember, baseline.maxEntriesPerMember)
      const perCatCustom    = differs(config.maxEntriesPerCategory, baseline.maxEntriesPerCategory)
      const reuseCustom     = differs(config.imageReusePolicy, baseline.imageReusePolicy)
      const withdrawCustom  = differs(config.allowWithdrawals, baseline.allowWithdrawals)
      const edgeCustom      = differs([config.imageLongEdgePreset, config.imageLongEdgeCustom], [baseline.imageLongEdgePreset, baseline.imageLongEdgeCustom])
      const captureCustom   = differs([config.requireCaptureDate, config.captureDateAmount, config.captureDateUnit], [baseline.requireCaptureDate, baseline.captureDateAmount, baseline.captureDateUnit])
      const count = [!perMemberCustom, !perCatCustom, !reuseCustom, !withdrawCustom, !edgeCustom, !captureCustom].filter(Boolean).length
      return {
        note: `${count} of 6 values on this step come from your ${start === 'template' ? 'template' : 'club defaults'}. Editing one here affects this competition only. You can change the club defaults any time under Competitions, then Defaults.`,
      }
    }
    if (step === 4) {
      const preset3 = config.judgingPreset
      const showScoring3 = kindOf(preset3) === 'judged'
      const scoreCustom    = differs([config.scoreMin, config.scoreMax], [baseline.scoreMin, baseline.scoreMax])
      const namesCustom    = differs(config.blindHideName, baseline.blindHideName)
      const commentsCustom = differs(config.judgeComments, baseline.judgeComments)
      const minScoreCustom = differs(config.minimumScoreToPublish, baseline.minimumScoreToPublish)
      const decimalsCustom = differs(config.allowDecimals, baseline.allowDecimals)
      const exifCustom     = differs(config.blindHideMetadata, baseline.blindHideMetadata)
      const count = [!scoreCustom, !namesCustom, !commentsCustom, !minScoreCustom, !decimalsCustom, !exifCustom].filter(() => showScoring3).filter(Boolean).length
      const total = showScoring3 ? 6 : 0
      return {
        note: total > 0
          ? `${count} of ${total} values on this step come from your ${start === 'template' ? 'template' : 'club defaults'}. Editing one here affects this competition only. You can change the club defaults any time under Competitions, then Defaults.`
          : 'Judging panel settings apply to this competition only.',
      }
    }
    if (step === 5) {
      return {
        note: 'Bands and standings rules are set up under Competitions, then Recognition & Standings. They only apply to this competition if you switch them on here.',
      }
    }
    if (step === 7) {
      return {
        note: 'Who can see results comes from your club defaults (Competitions, then Defaults). Dates are set per competition.',
      }
    }
    return null
  })()

  return (
    <ThemeCtx.Provider value={C}>
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth={false}
        slotProps={{
          backdrop: { sx: { bgcolor: 'rgba(10,14,19,0.82)' } },
          paper: {
            sx: {
              bgcolor: C.surface,
              border: `1px solid ${C.rule}`,
              borderRadius: '14px',
              boxShadow: '0 24px 60px rgba(0,0,0,.35)',
              maxWidth: 1040,
              width: 'calc(100vw - 64px)',
              height: '90vh',
              maxHeight: '90vh',
              m: 'auto',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            },
          },
        }}
      >
        {/* Header */}
        <div style={{ padding: '26px 32px 22px', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: C.textEyebrow }}>
              New competition
            </span>
            <span style={{ fontSize: 12, color: C.textEyebrow }}>Step {step} of {STEPS}</span>
          </div>
          <div style={{ marginTop: 8, fontSize: 27, fontWeight: 600, letterSpacing: '-.015em', color: C.textPrimary }}>
            {stepTitle}
          </div>
          <div style={{ marginTop: 6, fontSize: 13.5, lineHeight: 1.6, color: C.textMuted, maxWidth: '66ch' }}>
            {stepBlurb}
          </div>
          <BarStepper step={step} onStep={goTo} />
        </div>

        {/* Scrollable content */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {step === 1 && (
            <Step1
              name={name} onName={v => { setName(v); if (v.trim()) setNameError('') }}
              showFriendly={showFriendly} onShowFriendly={setShowFriendly}
              friendlyName={friendlyName} onFriendlyName={setFriendlyName}
              start={start} onStart={handleStart}
              templates={templates} selectedTemplateId={selectedTplId} onSelectTemplate={handleSelectTemplate}
              clubSlug={clubSlug}
              levelsEnabled={levelsEnabled} useLevels={config.useLevels} onUseLevels={v => onChange({ useLevels: v })}
            />
          )}
          {step === 2 && (
            <StepCompType config={config} onChange={onChange} baseline={baseline} />
          )}
          {step === 3 && (
            <Step2
              config={config} onChange={onChange}
              clubCategories={clubCategories} includedCats={includedCats} onIncludedCats={setIncludedCats}
              baseline={baseline} start={start}
            />
          )}
          {step === 4 && (
            <Step3
              config={config} onChange={onChange}
              baseline={baseline} start={start}
            />
          )}
          {step === 5 && (
            <Step4
              config={config} onChange={onChange}
              baseline={baseline} start={start}
              benchmarkBands={benchmarkBands ?? STARTER_BANDS}
              benchmarkTopScore={benchmarkTopScore ?? STARTER_TOP_SCORE}
            />
          )}
          {step === 6 && (
            <Step5
              name={name} config={config} baseline={baseline}
              includedCats={includedCats} baseCats={baseCats}
              start={start} selectedTemplate={selectedTemplate}
              saveTpl={saveTpl} onSaveTpl={setSaveTpl}
              tplAction={tplAction} onTplAction={setTplAction}
              tplName={tplName} onTplName={setTplName}
              onStep={goTo}
            />
          )}
          {step === 7 && (
            <Step6
              subOpen={subOpen} onSubOpen={setSubOpen}
              subClose={subClose} onSubClose={setSubClose}
              jugOpen={jugOpen} onJugOpen={setJugOpen}
              jugClose={jugClose} onJugClose={setJugClose}
              twoRounds={config.judgingRounds === 2 && kindOf(config.judgingPreset) === 'judged'}
              r2Open={r2Open} onR2Open={setR2Open} r2Close={r2Close} onR2Close={setR2Close}
              judgeIds={judgeIds} onJudgeIds={setJudgeIds}
              meeting={meeting} onMeeting={setMeeting}
              eventDate={eventDate} onEventDate={handleResultsDateChange}
              offsets={offsets} onOffsets={handleOffsetsChange}
              eventTime={eventTime} onEventTime={setEventTime}
              eventVenue={eventVenue} onEventVenue={setEventVenue}
              meetingLocations={meetingLocations}
              audience={audience} onAudience={setAudience}
              scorePublishTiming={scorePublishTiming} onScorePublishTiming={setScorePublishTiming}
              members={members} numberOfJudges={config.numberOfJudges} isVote={kindOf(config.judgingPreset) === 'vote'}
            />
          )}

          {step === 1 && nameError && (
            <div style={{ padding: '0 32px 16px', fontSize: 13, color: C.error }}>{nameError}</div>
          )}
        </div>

        {/* Defaults footer — pinned above button bar */}
        {footerForStep && (
          <DefFooter
            note={footerForStep.note}
          />
        )}

        {/* Button bar */}
        <div style={{
          borderTop: `1px solid ${C.rule}`, padding: '18px 32px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexShrink: 0,
        }}>
          <button
            onClick={() => setStep(s => Math.max(s - 1, 1))}
            disabled={step === 1}
            style={{
              fontSize: 14, borderRadius: 9, padding: '10px 20px', fontFamily: 'inherit',
              cursor: step === 1 ? 'default' : 'pointer',
              background: 'transparent',
              border: step === 1 ? `1px solid ${C.borderSubtle}` : `1px solid ${C.border}`,
              color: step === 1 ? C.textFaint : C.textSecondary,
            }}
          >
            Back
          </button>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={handleClose}
              style={{
                fontSize: 14, borderRadius: 9, padding: '10px 20px', fontFamily: 'inherit',
                cursor: 'pointer', background: 'transparent',
                border: `1px solid ${C.border}`, color: C.textSecondary,
              }}
            >
              Cancel
            </button>

            {step < 7 && (
              <button
                onClick={goNext}
                style={{
                  fontSize: 14, fontWeight: 600, borderRadius: 9, padding: '10px 22px',
                  fontFamily: 'inherit', cursor: 'pointer',
                  background: C.accent, border: `1px solid ${C.accentBorder}`, color: '#fff',
                }}
              >
                {step === 6 ? 'Continue to schedule' : 'Continue'}
              </button>
            )}

            {step === 7 && (
              <>
                <button
                  onClick={() => handleSave('draft')}
                  disabled={saving}
                  style={{
                    fontSize: 14, borderRadius: 9, padding: '10px 20px', fontFamily: 'inherit',
                    cursor: saving ? 'default' : 'pointer', background: 'transparent',
                    border: `1px solid ${C.border}`, color: C.textSecondary,
                  }}
                >
                  {saving ? 'Saving…' : 'Save as draft'}
                </button>
                <button
                  onClick={() => handleSave('open')}
                  disabled={saving}
                  style={{
                    fontSize: 14, fontWeight: 600, borderRadius: 9, padding: '10px 22px',
                    fontFamily: 'inherit', cursor: saving ? 'default' : 'pointer',
                    background: C.accent, border: `1px solid ${C.accentBorder}`, color: '#fff',
                  }}
                >
                  {saving ? 'Publishing…' : 'Publish competition'}
                </button>
              </>
            )}
          </div>
        </div>
      </Dialog>
    </ThemeCtx.Provider>
  )
}
