import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import PreviewPlayground from './PreviewPlayground'
import type { SubmissionForJudge } from '../[token]/judge/[categoryId]/page'

// Admin-only preview of the judge scoring screens. Uses sample images and never
// writes anything: every server action in JudgingClient is a no-op in preview mode.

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

export default async function JudgePreviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: adminRow } = await createServiceClient()
    .from('club_memberships').select('id').eq('user_id', user.id).eq('role', 'admin').limit(1).maybeSingle()
  if (!adminRow) redirect('/')

  return (
    <div className="min-h-screen" style={{ background: 'var(--surface-0)', color: 'var(--text-primary)' }}>
      <div style={{
        padding: '10px 16px', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap',
        background: 'var(--status-warning-bg)', color: 'var(--status-warning-text)',
        borderBottom: '1px solid var(--status-warning)', fontSize: 13,
      }}>
        <strong>Judge preview, sample data. Nothing is saved.</strong>
        <span>Tick the settings a competition could have to see what judges see. Club vote and year-end have no judge screen.</span>
      </div>
      <PreviewPlayground sample={SAMPLE} />
    </div>
  )
}
