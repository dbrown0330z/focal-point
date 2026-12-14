import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import JudgingClient from '../[token]/judge/[categoryId]/JudgingClient'
import PreviewAwardsOnly from './PreviewAwardsOnly'
import type { SubmissionForJudge } from '../[token]/judge/[categoryId]/page'

// Admin-only preview of the judge scoring screens. Uses sample images and never
// writes anything: every server action in JudgingClient is a no-op in preview mode.

const MODES = [
  { id: 'simple-scored', label: 'Ranked scoring',   scoreMin: 1, scoreMax: 10, accept: null as number | null },
  { id: 'salon',         label: 'Accept / decline', scoreMin: 1, scoreMax: 5,  accept: 3 },
  { id: 'awards-only',   label: 'Awards only',      scoreMin: 1, scoreMax: 10, accept: null as number | null },
] as const
const VIEWS = [
  { id: 'grid',   label: 'Grid view' },
  { id: 'single', label: 'Single image view' },
] as const

function sampleImage(n: number): string {
  const hue = (n * 47) % 360
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},45%,45%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},50%,25%)"/></linearGradient></defs><rect width="900" height="600" fill="url(#g)"/><text x="450" y="330" font-size="120" fill="rgba(255,255,255,0.7)" text-anchor="middle" font-family="sans-serif">${n}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const SAMPLE: SubmissionForJudge[] = Array.from({ length: 8 }, (_, i) => ({
  id: `preview-${i + 1}`, entryNumber: i + 1, imageTitle: `Sample image ${i + 1}`,
  description: null, thumbUrl: sampleImage(i + 1), fullUrl: sampleImage(i + 1),
  score: null, notes: null, rank: null, flagged: false,
  memberName: `Member ${i + 1}`, exifData: null, judgeUploadUrl: null,
}))

export default async function JudgePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; view?: string }>
}) {
  const sp = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: adminRow } = await createServiceClient()
    .from('club_memberships').select('id').eq('user_id', user.id).eq('role', 'admin').limit(1).maybeSingle()
  if (!adminRow) redirect('/')

  const mode = MODES.find(m => m.id === sp.mode) ?? MODES[0]
  const view = VIEWS.find(v => v.id === sp.view) ?? VIEWS[0]

  const pill = (active: boolean): React.CSSProperties => ({
    padding: '5px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, textDecoration: 'none',
    border: '1px solid var(--border-default)',
    background: active ? 'var(--toggle-selected)' : 'transparent',
    color: active ? '#fff' : 'var(--text-primary)',
  })

  return (
    <div className="min-h-screen" style={{ background: 'var(--surface-0)', color: 'var(--text-primary)' }}>
      <div style={{
        padding: '10px 16px', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap',
        background: 'var(--status-warning-bg)', color: 'var(--status-warning-text)',
        borderBottom: '1px solid var(--status-warning)', fontSize: 13,
      }}>
        <strong>Judge preview, sample data. Nothing is saved.</strong>
        <span style={{ display: 'flex', gap: 6 }}>
          {MODES.map(m => <Link key={m.id} href={`/judge/preview?mode=${m.id}&view=${view.id}`} style={pill(m.id === mode.id)}>{m.label}</Link>)}
        </span>
        {mode.id !== 'awards-only' && <span style={{ display: 'flex', gap: 6 }}>
          {VIEWS.map(v => <Link key={v.id} href={`/judge/preview?mode=${mode.id}&view=${v.id}`} style={pill(v.id === view.id)}>{v.label}</Link>)}
        </span>}
        <span>
          Member vote and end of year do not use a judge screen.
        </span>
      </div>
      {mode.id === 'awards-only' ? <PreviewAwardsOnly submissions={SAMPLE} /> : <JudgingClient
        key={`${mode.id}-${view.id}`}
        preview
        token="preview"
        categoryId="preview-cat"
        categoryName="Sample category"
        competitionTitle="Preview competition"
        submissions={SAMPLE}
        prevCategoryId={null}
        nextCategoryId={null}
        allCategories={[{ id: 'preview-cat', name: 'Sample category' }]}
        scoreMin={mode.scoreMin}
        scoreMax={mode.scoreMax}
        allowHalfPoints={false}
        requireFeedback={false}
        showMemberName={false}
        showExif={false}
        isSubmitted={false}
        preset={mode.id}
        acceptanceThreshold={mode.accept}
        initialView={view.id}
      />}
    </div>
  )
}
