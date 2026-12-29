import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import { aggregateScores } from '@/lib/judging/aggregate'
import type { AwardTier } from '@/types/competition'

export const dynamic = 'force-dynamic'

// Spreadsheet formula characters are neutralised so member-entered titles can't run as formulas.
function cell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const clubId = await requireClubId()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new NextResponse('Unauthorized', { status: 401 })

  const admin = createServiceClient()
  const { data: membership } = await admin
    .from('club_memberships')
    .select('role')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (membership?.role !== 'admin') return new NextResponse('Forbidden', { status: 403 })

  const { data: comp } = await admin
    .from('competitions')
    .select('id, title, club_id, score_aggregation, award_types, competition_categories(id, name)')
    .eq('id', id)
    .eq('club_id', clubId)
    .maybeSingle()
  if (!comp) return new NextResponse('Not found', { status: 404 })

  // number_of_judges added in migration 20261214000002 — tolerate it not having run.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: nj } = await (admin as any)
    .from('competitions').select('number_of_judges').eq('id', id).maybeSingle() as { data: { number_of_judges: number | null } | null }
  const numberOfJudges = Math.max(1, nj?.number_of_judges ?? 1)

  // Two-round judging (migration 20261214000008): finalists rank above everyone else.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: finalistRows } = await (admin as any)
    .from('submissions').select('id').eq('competition_id', id).eq('is_finalist', true) as { data: { id: string }[] | null }
  const finalistIds = new Set((finalistRows ?? []).map(r => r.id))

  const { data: subs } = await admin
    .from('submissions')
    .select(`id, category_id, member_level, images(title), profiles(display_name, first_name, last_name),
             scores(score, award_id, notes)`)
    .eq('competition_id', id)
    .eq('status', 'submitted')

  // Skill levels (migration 20261214000010): rank within each level and add a Level column.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: lvRow } = await (admin as any).from('competitions').select('uses_levels').eq('id', id).maybeSingle() as { data: { uses_levels: boolean | null } | null }
  const usesLevels = !!lvRow?.uses_levels

  const awardTiers = (comp.award_types ?? []) as unknown as AwardTier[]
  const awards = new Map(awardTiers.map(a => [a.id, a.label]))
  // Tiers are listed best first (1st, 2nd, 3rd, Honorable Mention), so the list position is the rank.
  const awardRank = new Map(awardTiers.map((a, i) => [a.id, i]))
  const cats = (comp.competition_categories ?? []) as { id: string; name: string }[]

  type Row = { awardIdx: number; level: string; finalist: boolean; cat: string; title: string; member: string; judgeScores: number[]; total: number | null; award: string; notes: string }
  const byCat = new Map<string, Row[]>()
  for (const sub of subs ?? []) {
    const img = sub.images as unknown as { title: string } | null
    const p = sub.profiles as unknown as { display_name: string | null; first_name: string | null; last_name: string | null } | null
    const scores = (sub.scores as unknown as { score: number | null; award_id: string | null; notes: string | null }[]) ?? []
    const nums = scores.filter(s => s.score !== null).map(s => s.score as number)
    const level = usesLevels ? ((sub as unknown as { member_level: string | null }).member_level ?? '') : ''
    const awardId = scores.map(s => s.award_id).find((a): a is string => !!a && awardRank.has(a))
    const row: Row = {
      awardIdx: awardId ? awardRank.get(awardId)! : Infinity,
      level,
      finalist: finalistIds.has(sub.id),
      cat: cats.find(c => c.id === sub.category_id)?.name ?? '',
      title: img?.title ?? 'Untitled',
      member: p?.display_name || [p?.first_name, p?.last_name].filter(Boolean).join(' ') || 'Unknown',
      judgeScores: nums,
      total: nums.length ? aggregateScores(nums, comp.score_aggregation ?? 'sum', numberOfJudges) : null,
      award: scores.map(s => s.award_id && awards.get(s.award_id)).filter(Boolean)[0] as string ?? '',
      notes: scores.map(s => s.notes).filter(Boolean).join(' | '),
    }
    const key = `${sub.category_id}|${level}`
    byCat.set(key, [...(byCat.get(key) ?? []), row])
  }

  const lines = [['Category', ...(usesLevels ? ['Level'] : []), 'Rank', 'Image title', 'Member', 'Judge scores', 'Final score', 'Award', 'Judge comments'].map(cell).join(',')]
  const keys = [...byCat.keys()].sort((a, b) => {
    const [ca, la] = a.split('|'), [cb, lb] = b.split('|')
    const ia = cats.findIndex(c => c.id === ca), ib = cats.findIndex(c => c.id === cb)
    return ia - ib || la.localeCompare(lb)
  })
  keys.forEach((key, keyIdx) => {
    // Blank line between groups so the sheet is easier to scan
    if (keyIdx > 0) lines.push('')
    // Awarded images first (in award order), then everything else; within each group by finalist, then score high to low.
    const rows = (byCat.get(key) ?? []).sort((a, b) =>
      (a.awardIdx === b.awardIdx ? 0 : a.awardIdx < b.awardIdx ? -1 : 1) ||
      Number(b.finalist) - Number(a.finalist) ||
      (b.total ?? -Infinity) - (a.total ?? -Infinity))
    let rank = 1
    rows.forEach((r, i) => {
      if (i > 0 && (r.total !== rows[i - 1].total || r.finalist !== rows[i - 1].finalist || r.awardIdx !== rows[i - 1].awardIdx)) rank = i + 1
      lines.push([r.cat, ...(usesLevels ? [r.level] : []), r.total === null ? '' : rank, r.title, r.member, r.judgeScores.join('; '),
        r.total === null ? '' : Math.round(r.total * 100) / 100, r.award, r.notes].map(cell).join(','))
    })
  })

  const filename = `${comp.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'results'}-results.csv`
  return new NextResponse('﻿' + lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
