import Button from '@mui/material/Button'
import CompetitionsTabNav from '../CompetitionsTabNav'
import { requireClubSlug } from '@/lib/club-context'
import { getPageToggles } from '@/lib/page-toggles'

export default async function CompetitionsLayout({ children }: { children: React.ReactNode }) {
  const clubSlug = await requireClubSlug()
  const { competitions } = await getPageToggles()
  return (
    <div>
      <div className="mb-3">
        <h1 className="text-[22px] font-bold tracking-[-0.015em] text-content-primary">Competitions</h1>
      </div>
      {competitions ? (
        <>
          <CompetitionsTabNav clubSlug={clubSlug} />
          {children}
        </>
      ) : (
        <div
          className="mt-6 max-w-xl rounded-lg border border-border-default bg-surface-2 p-6"
          style={{ background: 'var(--surface-2)' }}
        >
          <h2 className="mb-2 text-[18px] font-semibold text-content-primary">Competitions are turned off</h2>
          <p className="mb-4 text-[14px] text-content-secondary" style={{ lineHeight: 1.6 }}>
            Your current site configuration hides competitions from members, so no competitions can be created.
            To turn them back on, go to Navigation &amp; Pages, switch Competitions on, then come back here to create a competition.
          </p>
          <Button href={`/${clubSlug}/admin/content`} variant="contained">
            Go to Navigation &amp; Pages
          </Button>
        </div>
      )}
    </div>
  )
}
