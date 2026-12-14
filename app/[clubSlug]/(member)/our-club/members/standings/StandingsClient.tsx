'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import MuiSelect  from '@mui/material/Select'
import MenuItem   from '@mui/material/MenuItem'
import { skillLabel } from '@/lib/profile-options'
import TrophyIllustration from '@/components/illustrations/TrophyIllustration'
import { avatarGradient, avatarInitials } from '@/lib/avatar'
import type {
  PoyEntry,
  PoyConfig,
  AwardLeaderboardEntry,
  RecentAward,
  SeasonOption,
  CurrentProfile,
} from './page'

// ── Helpers ────────────────────────────────────────────────────────────────────

function ordinalSuffix(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7)   return `${days}d ago`
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

// ── Shared sub-components ──────────────────────────────────────────────────────

function Avatar({
  name,
  url,
  size = 32,
}: {
  name: string
  url:  string | null
  size?: number
}) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) }
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name}
        className="rounded-full object-cover border border-border-default flex-shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      className="flex items-center justify-center rounded-full text-white font-semibold flex-shrink-0"
      style={{ ...style, background: avatarGradient(name) }}
    >
      {avatarInitials(name)}
    </span>
  )
}


function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary mb-3">
      {children}
    </h2>
  )
}

function EmptyCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[10px] border border-border-default bg-surface-2 px-5 py-8 text-center">
      <p className="text-[13px] text-content-tertiary">{children}</p>
    </div>
  )
}

function NotConfiguredCard({ feature }: { feature: string }) {
  return (
    <div className="rounded-[10px] border border-border-default bg-surface-2 px-6 py-10 text-center">
      <svg className="mx-auto mb-3 h-8 w-8 text-content-tertiary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
      <p className="text-[14px] font-semibold text-content-primary mb-1">{feature} not configured</p>
      <p className="text-[13px] text-content-tertiary">
        Club admins can set this up in Club Defaults.
      </p>
    </div>
  )
}

// ── Skill level selector ───────────────────────────────────────────────────────

function LevelSelector({ levels, current }: { levels: string[]; current: string | null }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  function handleChange(value: string) {
    startTransition(() => {
      const p = new URLSearchParams(searchParams.toString())
      if (value) p.set('level', value); else p.delete('level')
      router.push(`?${p.toString()}`)
    })
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-content-secondary">Level</span>
      <MuiSelect
        size="small"
        displayEmpty
        value={current ?? ''}
        onChange={e => handleChange(String(e.target.value))}
        sx={{
          fontSize: 13, fontFamily: 'inherit', minWidth: 120,
          background: 'var(--surface-2)',
          color: 'var(--text-primary)',
          '& .MuiSelect-select': { color: 'var(--text-primary)' },
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-default)' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-strong)' },
          '& .MuiSvgIcon-root': { color: 'var(--text-secondary)' },
        }}
      >
        <MenuItem value="" sx={{ fontSize: 13, fontFamily: 'inherit' }}>All levels</MenuItem>
        {levels.map(l => (
          <MenuItem key={l} value={l} sx={{ fontSize: 13, fontFamily: 'inherit' }}>{l}</MenuItem>
        ))}
      </MuiSelect>
    </div>
  )
}

// ── Season selector ────────────────────────────────────────────────────────────

function SeasonSelector({
  options,
  current,
  tabParam,
}: {
  options:   SeasonOption[]
  current:   number
  tabParam?: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    startTransition(() => {
      const p = new URLSearchParams(searchParams.toString())
      p.set('season', e.target.value)
      if (tabParam) p.set('tab', tabParam)
      router.push(`?${p.toString()}`)
    })
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] text-content-secondary">Season</span>
      <MuiSelect
        size="small"
        value={current}
        onChange={e => handleChange({ target: { value: String(e.target.value) } } as React.ChangeEvent<HTMLSelectElement>)}
        sx={{
          fontSize: 13, fontFamily: 'inherit', minWidth: 120,
          background: 'var(--surface-2)',
          color: 'var(--text-primary)',
          '& .MuiSelect-select': { color: 'var(--text-primary)' },
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-default)' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--border-strong)' },
          '& .MuiSvgIcon-root': { color: 'var(--text-secondary)' },
        }}
      >
        {options.map(o => (
          <MenuItem key={o.year} value={o.year} sx={{ fontSize: 13, fontFamily: 'inherit' }}>
            {o.label}{o.isCurrent ? ' (current)' : ''}
          </MenuItem>
        ))}
      </MuiSelect>
    </div>
  )
}

// ── Current-user standing line ─────────────────────────────────────────────────

function MyStandingLine({
  entry,
  totalMembers,
  clubSlug,
}: {
  entry:        PoyEntry | null
  totalMembers: number
  clubSlug:     string
}) {
  if (!entry) {
    return (
      <p className="text-[13px] mb-4" style={{ color: 'var(--text-secondary)' }}>
        You haven&apos;t entered a scored competition this season yet.{' '}
        <Link href={`/${clubSlug}/competitions`} className="hover:underline" style={{ color: 'var(--action-primary)' }}>
          Enter a competition
        </Link>{' '}
        to appear in the standings.
      </p>
    )
  }
  return (
    <p className="text-[13px] mb-4" style={{ color: 'var(--text-secondary)' }}>
      You are in{' '}
      <strong style={{ color: 'var(--text-primary)' }}>
        {ordinalSuffix(entry.rank)}{entry.tied ? '=' : ''} place
      </strong>
      {' '}out of{' '}
      <strong style={{ color: 'var(--text-primary)' }}>{totalMembers} member{totalMembers !== 1 ? 's' : ''}</strong>
      {' '}with{' '}
      <strong style={{ color: 'var(--text-primary)' }}>{entry.score.toFixed(1)} pts</strong>
    </p>
  )
}

function MyAwardsCard({
  profile,
  entry,
}: {
  profile: CurrentProfile
  entry:   AwardLeaderboardEntry | null
}) {
  return (
    <div
      className="rounded-[10px] border px-5 py-4 mb-6"
      style={{
        borderColor:     'rgba(26,111,196,0.30)',
        backgroundColor: 'rgba(26,111,196,0.05)',
      }}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.07em] mb-3"
        style={{ color: 'var(--action-primary)' }}>
        Your awards this season
      </p>
      {entry ? (
        <>
          <div className="space-y-1 mb-2">
            {Object.entries(entry.byType).map(([name, count]) => (
              <p key={name} className="text-[13px] text-content-primary">
                <span className="font-medium">{name}</span>
                <span className="text-content-secondary"> × {count}</span>
              </p>
            ))}
          </div>
          <p className="text-[12px] text-content-tertiary">
            Total: {entry.total} award{entry.total !== 1 ? 's' : ''}
          </p>
        </>
      ) : (
        <p className="text-[13px] text-content-secondary">
          No awards yet this season. Keep entering competitions.
        </p>
      )}
    </div>
  )
}

// ── POY leaderboard ────────────────────────────────────────────────────────────

const INITIAL_SHOW = 20

// Rank column is 44px wide; member column starts immediately after.
// Both are sticky so they stay visible when the score columns scroll.
const RANK_W   = 44   // px
const MEMBER_W = 160  // px

// ── Shared table helpers ───────────────────────────────────────────────────────

const thBase = 'px-2 py-2 text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap'
const tdBase = 'px-2 py-3 text-[13px] tabular-nums'

function stickyRankStyle(): React.CSSProperties {
  return { position: 'sticky', left: 0, zIndex: 1, background: 'var(--surface-2)' }
}
function stickyMemberStyle(): React.CSSProperties {
  return { position: 'sticky', left: RANK_W, zIndex: 1, background: 'var(--surface-2)', boxShadow: '2px 0 4px -2px rgba(0,0,0,0.08)', minWidth: MEMBER_W }
}

// Sticky cells accept an optional hoverBg so the row hover effect spans them too
function RankCell({ entry, hoverBg }: { entry: PoyEntry; hoverBg?: boolean }) {
  return (
    <td
      className={`${tdBase} text-right font-semibold`}
      style={{ ...stickyRankStyle(), background: hoverBg ? 'var(--surface-1)' : 'var(--surface-2)', color: entry.rank <= 3 ? 'var(--text-primary)' : 'var(--text-secondary)', width: RANK_W }}
    >
      {entry.isCurrentUser && <span style={{ color: '#FACC15', marginRight: 1 }}>★</span>}
      {entry.rank}{entry.tied ? '=' : ''}
    </td>
  )
}
function MemberCell({ entry, hoverBg }: { entry: PoyEntry; hoverBg?: boolean }) {
  return (
    <td className={`${tdBase} pl-3`} style={{ ...stickyMemberStyle(), background: hoverBg ? 'var(--surface-1)' : 'var(--surface-2)' }}>
      <div className="flex items-center gap-2 min-w-0">
        <Avatar name={entry.displayName} url={entry.avatarUrl} size={24} />
        <span className="truncate text-[13px] font-medium" style={{ color: entry.isCurrentUser ? '#FACC15' : 'var(--text-primary)' }}>
          {entry.displayName}
        </span>
      </div>
    </td>
  )
}
function TotalCell({ score }: { score: number }) {
  return (
    <td className={`${tdBase} text-right pr-3 font-semibold`} style={{ color: 'var(--text-primary)', borderLeft: '1px solid var(--border-subtle)' }}>
      {score.toFixed(1)}
    </td>
  )
}

/** A "Show all / Show fewer" expander paired with a visible entries list. */
function ShowMoreButton({ count, total, showAll, onToggle }: { count: number; total: number; showAll: boolean; onToggle: () => void }) {
  const overflow = total - INITIAL_SHOW
  if (overflow <= 0) return null
  return (
    <button onClick={onToggle} className="mt-3 w-full rounded-[8px] border border-border-default bg-surface-2 py-2 text-[13px] text-content-secondary hover:bg-surface-1 transition-colors">
      {showAll ? 'Show fewer' : `Show all ${total} members`}
    </button>
  )
}

/** Table row that tracks its own hover and passes it to a render prop —
 *  allows sticky cells to update their background on hover too. */
function HoverRow({ render, borderBottom }: { render: (hovered: boolean) => React.ReactNode; borderBottom?: boolean }) {
  const [hovered, setHovered] = useState(false)
  return (
    <tr
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ background: hovered ? 'var(--surface-1)' : undefined, borderBottom: borderBottom ? '1px solid var(--border-subtle)' : undefined, transition: 'background 0.1s' }}
    >
      {render(hovered)}
    </tr>
  )
}

/** Compute how many score-slot columns to render for a given set of entries. */
function slotCount(scores: (number[])[], fixedN: number | null): number {
  if (fixedN !== null) return fixedN
  return Math.max(1, ...scores.map(s => s.length))
}

/** Build a human-readable description of the current scoring config. */
function scoringDescription(config: PoyConfig): string {
  if (!config.categoriesFactor) {
    if (config.branchACounting === 'top_n')
      return `Best ${config.branchATopN} score${config.branchATopN === 1 ? '' : 's'} from the entire season`
    if (config.branchACounting === 'exclude_lowest')
      return `All scores — ${config.branchAExcludeN} lowest excluded`
    return 'Sum of all scores'
  }
  if (config.separatePerCategory) {
    if (config.b1Counting === 'top_n')
      return `Top ${config.b1TopN} score${config.b1TopN === 1 ? '' : 's'} per category · separate standings`
    if (config.b1Counting === 'exclude_lowest')
      return `All scores per category — ${config.b1ExcludeN} lowest excluded · separate standings`
    return 'Sum of all scores per category · separate standings'
  }
  if (config.b2Counting === 'top_n')
    return `Top ${config.b2TopN} score${config.b2TopN === 1 ? '' : 's'} per category, combined total`
  return `All scores per category — ${config.b2ExcludeN} lowest excluded, combined total`
}

// ── View toggle ────────────────────────────────────────────────────────────────

function ViewToggle({ view, onChange }: { view: 'compact' | 'detailed'; onChange: (v: 'compact' | 'detailed') => void }) {
  return (
    <div className="flex overflow-hidden rounded-md border text-[12px] font-medium" style={{ borderColor: 'var(--border-default)' }}>
      {(['compact', 'detailed'] as const).map((v, i) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className="px-3 py-1.5 transition-colors"
          style={{
            background: view === v ? 'var(--surface-1)' : 'var(--surface-2)',
            color:      view === v ? 'var(--text-primary)' : 'var(--text-tertiary)',
            borderLeft: i > 0 ? '1px solid var(--border-default)' : undefined,
          }}
        >
          {v === 'compact' ? 'Summary' : 'Detail'}
        </button>
      ))}
    </div>
  )
}

// ── Branch A: overall standings (categories don't factor) ──────────────────────

function PoyTableOverall({
  entries,
  view,
  config,
}: {
  entries: PoyEntry[]
  view:    'compact' | 'detailed'
  config:  PoyConfig
}) {
  // Fixed slots for top_n, variable for all / exclude_lowest
  const fixedN    = config.branchACounting === 'top_n' ? config.branchATopN : null
  const numSlots  = slotCount(entries.map(e => e.allScores), fixedN)
  const slots     = Array.from({ length: numSlots }, (_, i) => i)

  return (
    <div className="rounded-[10px] border border-border-default bg-surface-2 overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
            <th className={`${thBase} text-right`} style={{ ...stickyRankStyle(), color: 'var(--text-tertiary)', width: RANK_W }}>Rank</th>
            <th className={`${thBase} text-left pl-3`} style={{ ...stickyMemberStyle(), color: 'var(--text-tertiary)' }}>Member</th>
            {view === 'detailed' && slots.map(i => (
              <th key={i} className="px-2 py-2 text-[10px] text-right w-12 whitespace-nowrap"
                style={{ color: 'var(--text-tertiary)', borderLeft: i === 0 ? '1px solid var(--border-subtle)' : undefined, fontWeight: 400 }}>
                {i + 1}
              </th>
            ))}
            <th className={`${thBase} text-right pr-3`} style={{ color: 'var(--text-tertiary)', borderLeft: '1px solid var(--border-subtle)' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <HoverRow
              key={entry.memberId}
              borderBottom={i < entries.length - 1}
              render={isHovered => (
                <>
                  <RankCell entry={entry} hoverBg={isHovered} />
                  <MemberCell entry={entry} hoverBg={isHovered} />
                  {view === 'detailed' && slots.map(si => (
                    <td key={si} className={`${tdBase} text-right w-12`}
                      style={{ color: entry.allScores[si] != null ? 'var(--text-primary)' : 'var(--text-disabled)', borderLeft: si === 0 ? '1px solid var(--border-subtle)' : undefined }}>
                      {entry.allScores[si] != null ? entry.allScores[si].toFixed(1) : '—'}
                    </td>
                  ))}
                  <TotalCell score={entry.score} />
                </>
              )}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Branch B2: per-category combined standings ─────────────────────────────────

function PoyTablePerCategory({
  entries,
  view,
  categoryNames,
  config,
}: {
  entries:       PoyEntry[]
  view:          'compact' | 'detailed'
  categoryNames: string[]
  config:        PoyConfig
}) {
  // Per-category slot counts
  const fixedN   = config.b2Counting === 'top_n' ? config.b2TopN : null
  const catSlots = Object.fromEntries(
    categoryNames.map(cat => [
      cat,
      Array.from({ length: slotCount(entries.map(e => e.byCategory[cat] ?? []), fixedN) }, (_, i) => i),
    ])
  )

  return (
    <div className="rounded-[10px] border border-border-default bg-surface-2 overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          {view === 'compact' ? (
            <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
              <th className={`${thBase} text-right`} style={{ ...stickyRankStyle(), color: 'var(--text-tertiary)', width: RANK_W }}>Rank</th>
              <th className={`${thBase} text-left pl-3`} style={{ ...stickyMemberStyle(), color: 'var(--text-tertiary)' }}>Member</th>
              {categoryNames.map(cat => (
                <th key={cat} className={`${thBase} text-right`}
                  style={{ color: 'var(--text-secondary)', borderLeft: '1px solid var(--border-subtle)', minWidth: '5rem' }}>
                  {cat}
                </th>
              ))}
              <th className={`${thBase} text-right pr-3`} style={{ color: 'var(--text-tertiary)', borderLeft: '1px solid var(--border-subtle)' }}>Total</th>
            </tr>
          ) : (
            <>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <th className={`${thBase} text-right`} style={{ ...stickyRankStyle(), color: 'var(--text-tertiary)', width: RANK_W }} rowSpan={2}>Rank</th>
                <th className={`${thBase} text-left pl-3`} style={{ ...stickyMemberStyle(), color: 'var(--text-tertiary)' }} rowSpan={2}>Member</th>
                {categoryNames.map(cat => (
                  <th key={cat} colSpan={catSlots[cat].length} className={`${thBase} text-center`}
                    style={{ color: 'var(--text-secondary)', borderLeft: '1px solid var(--border-subtle)' }}>
                    {cat}
                  </th>
                ))}
                <th className={`${thBase} text-right pr-3`} style={{ color: 'var(--text-tertiary)', borderLeft: '1px solid var(--border-subtle)' }} rowSpan={2}>Total</th>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                {categoryNames.flatMap(cat =>
                  catSlots[cat].map(i => (
                    <th key={`${cat}-${i}`} className="px-2 py-1 text-[10px] text-right w-12 whitespace-nowrap"
                      style={{ color: 'var(--text-tertiary)', borderLeft: i === 0 ? '1px solid var(--border-subtle)' : undefined, fontWeight: 400, letterSpacing: 0, textTransform: 'none' }}>
                      {i + 1}
                    </th>
                  ))
                )}
              </tr>
            </>
          )}
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <HoverRow key={entry.memberId} borderBottom={i < entries.length - 1} render={isHovered => (
              <>
                <RankCell entry={entry} hoverBg={isHovered} />
                <MemberCell entry={entry} hoverBg={isHovered} />
                {view === 'compact'
                  ? categoryNames.map(cat => {
                      const scores = entry.byCategory[cat] ?? []
                      const total  = scores.reduce((a, b) => a + b, 0)
                      return (
                        <td key={cat} className={`${tdBase} text-right`}
                          style={{ color: scores.length > 0 ? 'var(--text-primary)' : 'var(--text-disabled)', borderLeft: '1px solid var(--border-subtle)' }}>
                          {scores.length > 0 ? total.toFixed(1) : '—'}
                        </td>
                      )
                    })
                  : categoryNames.flatMap(cat => {
                      const scores = entry.byCategory[cat] ?? []
                      return catSlots[cat].map(si => (
                        <td key={`${cat}-${si}`} className={`${tdBase} text-right w-12`}
                          style={{ color: scores[si] != null ? 'var(--text-primary)' : 'var(--text-disabled)', borderLeft: si === 0 ? '1px solid var(--border-subtle)' : undefined }}>
                          {scores[si] != null ? scores[si].toFixed(1) : '—'}
                        </td>
                      ))
                    })
                }
                <TotalCell score={entry.score} />
              </>
            )} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Branch B1: separate standings per category ────────────────────────────────

function PoyTableSingleCategory({
  entries,
  catName,
  view,
  config,
}: {
  entries: PoyEntry[]
  catName: string
  view:    'compact' | 'detailed'
  config:  PoyConfig
}) {
  const fixedN   = config.b1Counting === 'top_n' ? config.b1TopN : null
  const numSlots = slotCount(entries.map(e => e.byCategory[catName] ?? []), fixedN)
  const slots    = Array.from({ length: numSlots }, (_, i) => i)

  return (
    <div className="rounded-[10px] border border-border-default bg-surface-2 overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
            <th className={`${thBase} text-right`} style={{ ...stickyRankStyle(), color: 'var(--text-tertiary)', width: RANK_W }}>Rank</th>
            <th className={`${thBase} text-left pl-3`} style={{ ...stickyMemberStyle(), color: 'var(--text-tertiary)' }}>Member</th>
            {view === 'detailed' && slots.map(i => (
              <th key={i} className="px-2 py-2 text-[10px] text-right w-12 whitespace-nowrap"
                style={{ color: 'var(--text-tertiary)', borderLeft: i === 0 ? '1px solid var(--border-subtle)' : undefined, fontWeight: 400 }}>
                {i + 1}
              </th>
            ))}
            <th className={`${thBase} text-right pr-3`} style={{ color: 'var(--text-tertiary)', borderLeft: '1px solid var(--border-subtle)' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => {
            const scores = entry.byCategory[catName] ?? []
            return (
              <HoverRow key={entry.memberId} borderBottom={i < entries.length - 1} render={isHovered => (
                <>
                  <RankCell entry={entry} hoverBg={isHovered} />
                  <MemberCell entry={entry} hoverBg={isHovered} />
                  {view === 'detailed' && slots.map(si => (
                    <td key={si} className={`${tdBase} text-right w-12`}
                      style={{ color: scores[si] != null ? 'var(--text-primary)' : 'var(--text-disabled)', borderLeft: si === 0 ? '1px solid var(--border-subtle)' : undefined }}>
                      {scores[si] != null ? scores[si].toFixed(1) : '—'}
                    </td>
                  ))}
                  <TotalCell score={entry.score} />
                </>
              )} />
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Combined POY leaderboard (dispatches to correct table type) ────────────────

function PoyLeaderboard({
  entries,
  standingsByCategory,
  hasCompetitions,
  categoryNames,
  poyConfig,
}: {
  entries:              PoyEntry[]
  standingsByCategory:  Record<string, PoyEntry[]>
  hasCompetitions:      boolean
  categoryNames:        string[]
  poyConfig:            PoyConfig
}) {
  const [showAll, setShowAll] = useState(false)
  const [view,    setView]    = useState<'compact' | 'detailed'>('compact')

  if (!hasCompetitions) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <TrophyIllustration size={120} />
        <p className="mt-4 text-[22px] font-bold tracking-[-0.01em]"
          style={{ fontFamily: 'var(--font-lora)', color: 'var(--text-secondary)' }}>No standings yet this season.</p>
        <p className="mt-2 text-[15px]" style={{ color: 'var(--text-secondary)' }}>Standings will appear once competition results are published.</p>
      </div>
    )
  }

  const isSeparate = poyConfig.categoriesFactor && poyConfig.separatePerCategory

  // For separate mode, check if any category has entries
  if (isSeparate && categoryNames.every(c => !standingsByCategory[c]?.length)) {
    return <EmptyCard>No scores recorded yet this season.</EmptyCard>
  }
  if (!isSeparate && entries.length === 0) {
    return <EmptyCard>No scores recorded yet this season.</EmptyCard>
  }

  const visible = showAll ? entries : entries.slice(0, INITIAL_SHOW)

  return (
    <>
      {/* View toggle */}
      <div className="flex justify-end">
        <ViewToggle view={view} onChange={setView} />
      </div>

      {isSeparate ? (
        // ── Branch B1: one table per category ──────────────────────────────
        <div className="space-y-6">
          {categoryNames.map(cat => {
            const catEntries = standingsByCategory[cat] ?? []
            if (catEntries.length === 0) return null
            return (
              <div key={cat}>
                <h3 className="text-[13px] font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>{cat}</h3>
                <PoyTableSingleCategory entries={catEntries} catName={cat} view={view} config={poyConfig} />
              </div>
            )
          })}
        </div>
      ) : poyConfig.categoriesFactor ? (
        // ── Branch B2: per-category combined ───────────────────────────────
        <>
          <PoyTablePerCategory entries={visible} view={view} categoryNames={categoryNames} config={poyConfig} />
          <ShowMoreButton count={visible.length} total={entries.length} showAll={showAll} onToggle={() => setShowAll(s => !s)} />
        </>
      ) : (
        // ── Branch A: overall ───────────────────────────────────────────────
        <>
          <PoyTableOverall entries={visible} view={view} config={poyConfig} />
          <ShowMoreButton count={visible.length} total={entries.length} showAll={showAll} onToggle={() => setShowAll(s => !s)} />
        </>
      )}
    </>
  )
}

// ── Award leaderboard ──────────────────────────────────────────────────────────

function AwardLeaderboard({
  entries,
}: {
  entries: AwardLeaderboardEntry[]
}) {
  const [showAll, setShowAll] = useState(false)

  if (entries.length === 0) {
    return <EmptyCard>No awards recorded this season yet.</EmptyCard>
  }

  // Collect all unique award type names across all entries
  const allTypes = [...new Set(entries.flatMap(e => Object.keys(e.byType)))]
  const visible  = showAll ? entries : entries.slice(0, INITIAL_SHOW)
  const overflow = entries.length - INITIAL_SHOW

  return (
    <>
      <div className="rounded-[10px] border border-border-default bg-surface-2 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-2.5">
          <span className="w-6 flex-shrink-0 text-[11px] font-semibold uppercase tracking-wide text-content-tertiary">#</span>
          <span className="flex-1 text-[11px] font-semibold uppercase tracking-wide text-content-tertiary">Member</span>
          {allTypes.map(t => (
            <span key={t} className="w-20 flex-shrink-0 text-right text-[11px] font-semibold uppercase tracking-wide text-content-tertiary truncate">
              {t}
            </span>
          ))}
          <span className="w-14 flex-shrink-0 text-right text-[11px] font-semibold uppercase tracking-wide text-content-tertiary">Total</span>
        </div>

        {visible.map((entry, i) => (
          <div
            key={entry.memberId}
            className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-1 ${
              i < visible.length - 1 ? 'border-b border-border-subtle' : ''
            } ${entry.isCurrentUser ? 'bg-[rgba(26,111,196,0.04)]' : ''}`}
          >
            <span className="w-6 flex-shrink-0 text-[13px] text-content-tertiary tabular-nums">{i + 1}</span>
            <div className="flex flex-1 items-center gap-2.5 min-w-0">
              <Avatar name={entry.displayName} url={entry.avatarUrl} size={28} />
              <span className="text-[13px] font-medium truncate" style={{ color: entry.isCurrentUser ? '#FACC15' : 'var(--text-primary)' }}>
                {entry.isCurrentUser && (
                  <span className="mr-1 text-[11px]" style={{ color: '#FACC15' }}>★</span>
                )}
                {entry.displayName}
              </span>
            </div>
            {allTypes.map(t => (
              <span key={t} className="w-20 flex-shrink-0 text-right text-[13px] tabular-nums text-content-secondary">
                {entry.byType[t] ?? '—'}
              </span>
            ))}
            <span className="w-14 flex-shrink-0 text-right text-[14px] font-semibold tabular-nums text-content-primary">
              {entry.total}
            </span>
          </div>
        ))}
      </div>

      {overflow > 0 && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-3 w-full rounded-[8px] border border-border-default bg-surface-2 py-2 text-[13px] text-content-secondary hover:bg-surface-1 transition-colors"
        >
          Show all {entries.length} members
        </button>
      )}
      {showAll && entries.length > INITIAL_SHOW && (
        <button
          onClick={() => setShowAll(false)}
          className="mt-3 w-full rounded-[8px] border border-border-default bg-surface-2 py-2 text-[13px] text-content-secondary hover:bg-surface-1 transition-colors"
        >
          Show fewer
        </button>
      )}
    </>
  )
}

// ── Recent awards feed ─────────────────────────────────────────────────────────

function RecentAwardsFeed({ awards }: { awards: RecentAward[] }) {
  const [showAll, setShowAll] = useState(false)

  if (awards.length === 0) return null

  const FEED_INITIAL = 10
  const visible  = showAll ? awards : awards.slice(0, FEED_INITIAL)
  const overflow = awards.length - FEED_INITIAL

  return (
    <section className="mt-8">
      <SectionLabel>Recent awards</SectionLabel>
      <div className="divide-y divide-border-subtle rounded-[10px] border border-border-default bg-surface-2 overflow-hidden">
        {visible.map((a, i) => (
          <div key={i} className="flex items-start gap-3 px-4 py-3 hover:bg-surface-1 transition-colors">
            <Avatar name={a.memberName} url={a.memberAvatarUrl} size={32} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-content-primary">
                {a.memberName}
              </p>
              <p className="text-[12px] text-content-secondary mt-0.5">
                <span style={{ color: '#FACC15' }}>{a.awardName}</span>
                {' · '}{a.competitionTitle}
              </p>
            </div>
            <span className="flex-shrink-0 text-[11px] text-content-tertiary whitespace-nowrap">
              {timeAgo(a.awardedAt)}
            </span>
          </div>
        ))}
      </div>
      {overflow > 0 && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-3 w-full rounded-[8px] border border-border-default bg-surface-2 py-2 text-[13px] text-content-secondary hover:bg-surface-1 transition-colors"
        >
          Show {overflow} more
        </button>
      )}
    </section>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

type Tab = 'poy' | 'benchmark' | 'awards'

export default function StandingsClient({
  currentProfile,
  seasonYear,
  seasonOptions,
  levels = [],
  activeLevel = null,
  hasCompetitionsThisSeason,
  poyConfig,
  poyStandings,
  poyStandingsByCategory,
  categoryNames,
  lastUpdatedAt,
  poyConfigured,
  benchmarkConfigured,
  awardsConfigured,
  awardLeaderboard,
  recentAwards,
  initialTab,
  clubSlug,
}: {
  currentProfile:            CurrentProfile | null
  seasonYear:                number
  seasonOptions:             SeasonOption[]
  levels?:                   string[]
  activeLevel?:              string | null
  hasCompetitionsThisSeason: boolean
  poyConfig:                 PoyConfig
  poyStandings:              PoyEntry[]
  poyStandingsByCategory:    Record<string, PoyEntry[]>
  categoryNames:             string[]
  lastUpdatedAt:             string | null
  poyConfigured:             boolean
  benchmarkConfigured:       boolean
  awardsConfigured:          boolean
  awardLeaderboard:          AwardLeaderboardEntry[]
  recentAwards:              RecentAward[]
  initialTab:                Tab
  clubSlug:                  string
}) {
  const [tab, setTab] = useState<Tab>(initialTab)

  // For separate-per-category mode poyStandings is empty; find the user in any category
  const allPoyEntries  = poyConfig.categoriesFactor && poyConfig.separatePerCategory
    ? Object.values(poyStandingsByCategory).flat()
    : poyStandings
  const currentUserPoy    = allPoyEntries.find(e => e.isCurrentUser) ?? null
  const totalPoyMembers   = poyConfig.categoriesFactor && poyConfig.separatePerCategory
    ? Math.max(...Object.values(poyStandingsByCategory).map(a => a.length), 0)
    : poyStandings.length
  const currentUserAwards = awardLeaderboard.find(e => e.isCurrentUser) ?? null

  const TABS: { key: Tab; label: string }[] = [
    ...(poyConfigured       ? [{ key: 'poy'       as Tab, label: 'Photographer of the Year' }] : []),
    ...(benchmarkConfigured ? [{ key: 'benchmark' as Tab, label: 'Benchmark'                }] : []),
    ...(awardsConfigured    ? [{ key: 'awards'    as Tab, label: 'Awards'                   }] : []),
  ]

  return (
    <div className="space-y-6">

      {/* Page header — title + last updated + season selector */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="font-bold text-content-primary" style={{ fontFamily: 'var(--font-heading)', fontSize: 28, letterSpacing: '-0.02em' }}>Standings</h1>
          {lastUpdatedAt && (
            <span className="flex items-center gap-1" style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              Updated {new Date(lastUpdatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          {levels.length > 0 && <LevelSelector levels={levels} current={activeLevel} />}
          <SeasonSelector options={seasonOptions} current={seasonYear} tabParam={tab} />
        </div>
      </div>

      {/* Tabs — only render the bar when there are multiple tabs to switch between */}
      {TABS.length > 1 && (
        <div className="flex items-center gap-1 border-b border-border-subtle">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2.5 transition-colors border-b-2 -mb-px uppercase tracking-wide ${
                tab === key
                  ? 'border-action-primary text-action-primary font-bold'
                  : 'border-transparent text-content-secondary font-medium hover:text-content-primary'
              }`}
              style={{ fontSize: 14 }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* ── POY tab ──────────────────────────────────────────────────── */}
      {tab === 'poy' && (
        <div className="space-y-4">
          <PoyLeaderboard
            entries={poyStandings}
            standingsByCategory={poyStandingsByCategory}
            hasCompetitions={hasCompetitionsThisSeason}
            categoryNames={categoryNames}
            poyConfig={poyConfig}
          />
        </div>
      )}

      {/* ── Benchmark tab ────────────────────────────────────────────── */}
      {tab === 'benchmark' && (
        <div className="space-y-6">
          {benchmarkConfigured ? (
            // Future: show distribution bars + expandable bands
            <EmptyCard>Benchmark data coming soon.</EmptyCard>
          ) : (
            <NotConfiguredCard feature="Benchmark" />
          )}
        </div>
      )}

      {/* ── Awards tab ───────────────────────────────────────────────── */}
      {tab === 'awards' && (
        <div className="space-y-6">
          {!awardsConfigured ? (
            <NotConfiguredCard feature="Awards" />
          ) : (
            <>
              {currentProfile && (
                <MyAwardsCard profile={currentProfile} entry={currentUserAwards} />
              )}
              <AwardLeaderboard entries={awardLeaderboard} />
              <RecentAwardsFeed awards={recentAwards} />
            </>
          )}
        </div>
      )}

    </div>
  )
}
