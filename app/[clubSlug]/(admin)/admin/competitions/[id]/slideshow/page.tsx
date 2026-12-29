import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId, requireClubSlug } from '@/lib/club-context'
import { aggregateScores } from '@/lib/judging/aggregate'
import { parseSlideshowSettings, type Slide } from '@/lib/slideshow'
import type { AwardTier } from '@/types/competition'
import { SlideshowClient } from './SlideshowClient'

export const dynamic = 'force-dynamic'

export default async function SlideshowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const clubId = await requireClubId()
  const clubSlug = await requireClubSlug()

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${clubSlug}/login`)
  const admin = createServiceClient()
  const { data: membership } = await admin.from('club_memberships').select('role').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
  if (membership?.role !== 'admin') notFound()

  const { data: comp } = await admin
    .from('competitions')
    .select('id, title, score_aggregation, award_types, competition_categories(id, name)')
    .eq('id', id).eq('club_id', clubId).maybeSingle()
  if (!comp) notFound()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: nj } = await (admin as any).from('competitions').select('number_of_judges').eq('id', id).maybeSingle() as { data: { number_of_judges: number | null } | null }
  const numberOfJudges = Math.max(1, nj?.number_of_judges ?? 1)

  const { data: subs } = await admin
    .from('submissions')
    .select('id, category_id, images(title, storage_path), profiles(display_name, first_name, last_name), scores(score, award_id)')
    .eq('competition_id', id)
    .eq('status', 'submitted')

  const tiers = (comp.award_types ?? []) as unknown as AwardTier[]
  const awardLabel = new Map(tiers.map(a => [a.id, a.label]))
  const awardRank = new Map(tiers.map((a, i) => [a.id, i]))
  const cats = (comp.competition_categories ?? []) as { id: string; name: string }[]

  type Item = { catId: string; awardIdx: number; total: number | null; slide: Extract<Slide, { kind: 'image' }> }
  const items: Item[] = []
  for (const sub of subs ?? []) {
    const img = sub.images as unknown as { title: string; storage_path: string } | null
    if (!img) continue
    const p = sub.profiles as unknown as { display_name: string | null; first_name: string | null; last_name: string | null } | null
    const scores = (sub.scores as unknown as { score: number | null; award_id: string | null }[]) ?? []
    const nums = scores.filter(s => s.score !== null).map(s => s.score as number)
    const total = nums.length ? Math.round(aggregateScores(nums, comp.score_aggregation ?? 'sum', numberOfJudges) * 100) / 100 : null
    const awardId = scores.map(s => s.award_id).find((a): a is string => !!a && awardRank.has(a))
    items.push({
      catId: sub.category_id,
      awardIdx: awardId ? awardRank.get(awardId)! : Infinity,
      total,
      slide: {
        kind: 'image',
        url: admin.storage.from('images').getPublicUrl(img.storage_path).data.publicUrl,
        title: img.title ?? 'Untitled',
        maker: p?.display_name || [p?.first_name, p?.last_name].filter(Boolean).join(' ') || '',
        score: total,
        award: awardId ? awardLabel.get(awardId) ?? '' : '',
        category: cats.find(c => c.id === sub.category_id)?.name ?? '',
      },
    })
  }

  // Same order as the results spreadsheet: by category, awarded images first (best award first), then score high to low.
  const slides: Slide[] = []
  for (const cat of cats) {
    const rows = items.filter(i => i.catId === cat.id).sort((a, b) =>
      (a.awardIdx === b.awardIdx ? 0 : a.awardIdx < b.awardIdx ? -1 : 1) || (b.total ?? -Infinity) - (a.total ?? -Infinity))
    if (rows.length === 0) continue
    slides.push({ kind: 'category', category: cat.name })
    for (const r of rows) slides.push(r.slide)
  }

  // slideshow_settings is added by migration 20261229000001; fall back to defaults if it has not run.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: cs } = await (admin as any).from('club_settings').select('slideshow_settings').eq('club_id', clubId).maybeSingle() as { data: { slideshow_settings: unknown } | null }

  return (
    <SlideshowClient
      title={comp.title}
      backHref={`/${clubSlug}/admin/competitions/${id}`}
      slides={slides}
      defaults={parseSlideshowSettings(cs?.slideshow_settings)}
    />
  )
}
