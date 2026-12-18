'use client'

import ResultsClient from '../../[clubSlug]/(member)/competitions/results/[id]/ResultsClient'
import type { ResultsData, RankedEntry } from '../../[clubSlug]/(member)/competitions/results/[id]/page'
import type { SubmissionForJudge } from '../[token]/judge/[categoryId]/page'

type Tier = { id: string; label: string; fixedCount?: number | null }

// Fixed fractions of the top score so the preview is stable between renders.
const SHARES = [0.96, 0.9, 0.86, 0.8, 0.74, 0.66, 0.58, 0.46]

/** Results page built from sample data and the same settings as the judge preview. Nothing is saved. */
export default function PreviewResults({ sample, scoreMax, judges, levels, anon, awardTypes, salonThreshold, scored }: {
  scored: boolean               // false for awards-only: no scores, awards only
  sample: SubmissionForJudge[]
  scoreMax: number
  judges: number
  levels: boolean
  anon: boolean
  awardTypes: Tier[]            // empty when awards are off
  salonThreshold: number | null // accept/decline cut-off; null for other types
}) {
  // Two sample categories without levels, so the category chart and heat map show up like a real club
  const groups = levels ? ['Novice', 'Intermediate', 'Advanced'] : ['Open', 'Nature']
  const categories = groups.map((level, gi) => {
    const subs = sample.filter((_, i) => i % groups.length === gi)
    // Awards go out in rank order, once per level
    const queue = awardTypes.flatMap(t => Array.from({ length: Math.max(1, t.fixedCount ?? 1) }, () => t))
    const entries: RankedEntry[] = subs.map((s, i) => {
      const share = SHARES[(i + gi) % SHARES.length]
      const score = Math.max(1, Math.round(scoreMax * share)) * judges
      const award = queue[i] ?? null
      return {
        rank: i + 1, submissionId: s.id, imageTitle: s.imageTitle, imageUrl: s.fullUrl,
        memberName: anon ? 'Member' : (s.memberName ?? 'Member'),
        categoryId: `cat-${gi}`, categoryName: level ? `Sample category — ${level}` : 'Sample category',
        aggregatedScore: scored ? score : null, awardId: award?.id ?? null, awardLabel: award?.label ?? null,
        judgeNotes: i === 0 ? ['Strong composition and clean edges.'] : [],
      }
    })
    return { categoryId: `cat-${gi}`, categoryName: `Sample category — ${level}`, entries }
  })
  const total = categories.reduce((n, c) => n + c.entries.length, 0)
  const all = categories.flatMap(c => c.entries)
  const data: ResultsData = {
    id: 'preview', title: 'Preview competition', closesAt: null, resultsAt: null,
    judgeNames: Array.from({ length: judges }, (_, i) => `Judge ${i + 1}`),
    scoreAggregation: 'sum', awardsEnabled: awardTypes.length > 0, hasScores: scored, categories,
    totalImages: total, membersSubmitted: total, totalMembers: total + 4,
    averageScore: all.reduce((n, e) => n + (e.aggregatedScore ?? 0), 0) / Math.max(1, all.length),
    mySubmissionIds: [],
  }
  return (
    <div style={{ background: 'var(--surface-0)', color: 'var(--text-primary)', padding: '16px 0' }}>
      {salonThreshold !== null && (
        <p style={{ padding: '0 24px', fontSize: 13, color: 'var(--text-secondary)' }}>
          Accept/decline: entries scoring {salonThreshold} or higher are accepted. The real results page shows whatever scores it holds.
        </p>
      )}
      {/* Same width and padding as the member layout's main area */}
      <div className="mx-auto w-full max-w-6xl px-4 py-4">
        <ResultsClient data={data} clubSlug="preview" />
      </div>
    </div>
  )
}
