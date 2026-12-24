import { getClubTimezone } from '@/lib/club-timezone'
import { createClient } from '@/lib/supabase/server'
import { isScheduled, displayStatus } from '@/lib/competition-status'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubSlug, requireClubId } from '@/lib/club-context'
import Link from 'next/link'
import AdminWelcomeModal from '@/components/admin/AdminWelcomeModal'
import PlanCard from '@/components/admin/PlanCard'
import { getClubContext } from '@/lib/club-context'

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return 'Yesterday'
  if (days < 7)   return `${days}d ago`
  return new Date(dateStr).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' })
}

function clubSettingsName(s: unknown): string | null {
  return ((s as { club_name?: string | null } | null)?.club_name ?? '').trim() || null
}

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: openPlan } = await searchParams
  const clubSlug = await requireClubSlug()
  const clubId   = await requireClubId()
  const clubTz   = await getClubTimezone(clubId)
  const supabase = await createClient()
  const admin = createServiceClient()

  // Phase 1: counts, competitions, settings (all club-scoped)
  const [
    { count: pendingCount },
    { count: memberCount },
    { count: newMemberCount },
    { data: activeCompetitions },
    { data: recentCompetitions },
    { data: clubSettings },
    { data: clubRow },
    { data: recentMemberships },
  ] = await Promise.all([
    admin.from('club_memberships').select('id', { count: 'exact', head: true }).eq('club_id', clubId).in('membership_status', ['pending', 'approved']),
    admin.from('club_memberships').select('id', { count: 'exact', head: true }).eq('club_id', clubId).in('membership_status', ['active', 'complimentary']),
    admin.from('club_memberships').select('id', { count: 'exact', head: true }).eq('club_id', clubId).in('membership_status', ['active', 'complimentary']).gte('created_at', new Date(Date.now() - 30 * 86400000).toISOString()),
    admin.from('competitions').select('id, title, status, opens_at, closes_at').eq('club_id', clubId).in('status', ['open', 'judging']).is('deleted_at', null).order('created_at', { ascending: false }),
    admin.from('competitions').select('id, title, created_at').eq('club_id', clubId).is('deleted_at', null).order('created_at', { ascending: false }).limit(10),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (admin.from('club_settings').select('membership_terms_reviewed, approval_mode, club_name, dues_annual_standard, dues_manual_methods').eq('club_id', clubId).single() as any),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (admin.from('clubs') as any).select('verified_at, plan, charity').eq('id', clubId).single() as Promise<{ data: { verified_at: string | null; plan: string | null; charity: string | null } | null }>,
    admin.from('club_memberships').select('user_id, created_at').eq('club_id', clubId).order('created_at', { ascending: false }).limit(10),
  ])

  // Phase 2: look up display names for recent memberships
  const recentMemberIds = (recentMemberships ?? []).map(m => m.user_id)
  const { data: recentProfiles } = recentMemberIds.length > 0
    ? await admin.from('profiles').select('id, display_name').in('id', recentMemberIds)
    : { data: [] }
  const profileNameById = Object.fromEntries((recentProfiles ?? []).map(p => [p.id, p.display_name]))

  // Phase 3: scope submissions to this club's competitions
  const allClubCompIds = (activeCompetitions ?? []).map(c => c.id)
    .concat((recentCompetitions ?? []).map(c => c.id))
  const uniqueCompIds = [...new Set(allClubCompIds)]
  const { data: recentSubmissions } = uniqueCompIds.length > 0
    ? await admin.from('submissions').select('id, submitted_at, images(title), profiles!member_id(display_name)').in('competition_id', uniqueCompIds).order('submitted_at', { ascending: false }).limit(10)
    : { data: [] }

  // Needs attention: active competitions with no judge, and results waiting to be published
  const activeIds = (activeCompetitions ?? []).map(c => c.id)
  const { data: judgeRows } = activeIds.length > 0
    ? await admin.from('judge_tokens').select('competition_id').eq('club_id', clubId).in('competition_id', activeIds)
    : { data: [] }
  const judgedIds = new Set((judgeRows ?? []).map(j => j.competition_id))
  const { data: resultsPending } = await admin.from('competitions').select('id, title').eq('club_id', clubId).eq('status', 'results_pending').is('deleted_at', null)
  type Attention = { text: string; href: string; cta: string }
  const attention: Attention[] = [
    ...(activeCompetitions ?? []).filter(c => !judgedIds.has(c.id)).map(c => ({
      text: `${c.title} has no judge yet`,
      href: `/${clubSlug}/admin/competitions/${c.id}`,
      cta: 'Assign judge',
    })),
    ...(resultsPending ?? []).map(c => ({
      text: `${c.title} is waiting for results to be published`,
      href: `/${clubSlug}/admin/competitions/${c.id}`,
      cta: 'Review results',
    })),
  ]

  // Welcome modal: shown once per admin per club. If the column is missing
  // (migration not applied yet) the query errors and the modal is skipped.
  const { data: { user } } = await supabase.auth.getUser()
  let showWelcome = false
  let welcomeName = 'there'
  let welcomeAvailable = false
  if (user) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: seenRow, error: seenErr } = await (admin.from('club_memberships') as any)
      .select('admin_welcome_seen_at').eq('club_id', clubId).eq('user_id', user.id).maybeSingle()
    welcomeAvailable = !seenErr && !!seenRow
    showWelcome = welcomeAvailable && seenRow.admin_welcome_seen_at == null
    if (welcomeAvailable) {
      const { data: me } = await admin.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
      welcomeName = me?.display_name?.trim().split(' ')[0] || 'there'
    }
  }
  const welcomeClubName = (clubSettingsName(clubSettings) || (await getClubContext())?.clubName || 'your club')

  // Trial banner calculation
  const TRIAL_DAYS = 60
  let trialDaysLeft: number | null = null
  let trialEndDate: string | null = null
  if (clubRow?.verified_at) {
    const end = new Date(clubRow.verified_at).getTime() + TRIAL_DAYS * 86400000
    trialDaysLeft = Math.ceil((end - Date.now()) / 86400000)
    trialEndDate = new Date(end).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
  }

  const settings        = clubSettings as any
  const duesFee         = settings?.dues_annual_standard as number | null
  const duesMethods     = ((settings?.dues_manual_methods ?? []) as string[])
  const METHOD_LABELS: Record<string, string> = { cheque: 'cheque', etransfer: 'e-Transfer', 'paypal-link': 'PayPal', venmo: 'Venmo', cashapp: 'Cash App', zelle: 'Zelle' }
  const termsReviewed   = settings?.membership_terms_reviewed ?? true
  const isAdminApproval = settings?.approval_mode === 'admin_approval'

  // Build merged activity feed: image submissions, new members and new competitions (not admin edits),
  // newest first, last 10.
  type ActivityItem = { at: string; time: string; label: string; detail: string; dot: string; href: string }
  const activity: ActivityItem[] = []

  for (const s of recentSubmissions ?? []) {
    const img = s.images as { title: string } | null
    const prof = s.profiles as { display_name: string } | null
    activity.push({
      at:     s.submitted_at,
      time:   timeAgo(s.submitted_at),
      label:  'Image submitted',
      detail: [img?.title, prof?.display_name].filter(Boolean).join(' · '),
      dot:    'var(--action-primary)',
      href:   `/${clubSlug}/admin/competitions`,
    })
  }
  for (const m of recentMemberships ?? []) {
    const displayName = profileNameById[m.user_id] ?? 'Someone'
    activity.push({
      at:     m.created_at,
      time:   timeAgo(m.created_at),
      label:  'Member registered',
      detail: `${displayName} joined`,
      dot:    'var(--status-success)',
      href:   `/${clubSlug}/admin/members`,
    })
  }
  for (const c of recentCompetitions ?? []) {
    activity.push({
      at:     c.created_at,
      time:   timeAgo(c.created_at),
      label:  'Competition created',
      detail: c.title,
      dot:    'var(--text-tertiary)',
      href:   `/${clubSlug}/admin/competitions/${c.id}`,
    })
  }
  activity.sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime())
  const activityFeed = activity.slice(0, 10)

  const stats = [
    ...(isAdminApproval ? [{ label: 'Pending approvals', value: pendingCount ?? 0, href: `/${clubSlug}/admin/members`, urgent: (pendingCount ?? 0) > 0 }] : []),
    { label: 'Active members', value: memberCount ?? 0, href: `/${clubSlug}/admin/members`, urgent: false },
    { label: 'New members, last 30 days', value: newMemberCount ?? 0, href: `/${clubSlug}/admin/members`, urgent: false },
  ]

  const quickActions = [
    { label: 'Add resource',     href: `/${clubSlug}/admin/resources/new` },
    { label: 'New competition', href: `/${clubSlug}/admin/competitions?new=1` },
    { label: 'Edit homepage',   href: `/${clubSlug}/admin/content/homepage` },
    { label: 'Club documents',  href: `/${clubSlug}/admin/club-documents` },
  ]

  return (
    <div className="space-y-8">
      {welcomeAvailable && <AdminWelcomeModal name={welcomeName} clubName={welcomeClubName} autoOpen={showWelcome} />}
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.015em] text-content-primary">Dashboard</h1>
        <p className="mt-1 text-sm text-content-secondary">Club overview</p>
      </div>

      {/* Trial banner */}
      {trialDaysLeft !== null && trialDaysLeft > 0 && (
        <div className="flex items-start gap-3 rounded-[10px] border border-[--action-primary] bg-[--surface-2] px-5 py-4" style={{ borderColor: 'var(--action-primary)', background: 'rgba(26,111,196,0.06)' }}>
          <svg className="mt-0.5 h-4 w-4 flex-shrink-0" style={{ color: 'var(--action-primary)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold" style={{ color: 'var(--action-primary)' }}>
              Free trial — {trialDaysLeft} {trialDaysLeft === 1 ? 'day' : 'days'} remaining
            </p>
            <p className="mt-0.5 text-[12px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Your trial ends on {trialEndDate}. All features are fully available during the trial with no limits.
            </p>
          </div>
          <Link
            href={`/${clubSlug}/admin?plan=1`}
            className="flex-shrink-0 rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors"
            style={{ color: 'var(--action-primary)', border: '1px solid var(--action-primary)', background: 'transparent' }}
          >
            Upgrade
          </Link>
        </div>
      )}

      {trialDaysLeft !== null && trialDaysLeft <= 0 && (
        <div className="flex items-start gap-3 rounded-[10px] border px-5 py-4" style={{ borderColor: 'var(--status-error)', background: 'var(--status-error-bg)' }}>
          <svg className="mt-0.5 h-4 w-4 flex-shrink-0" style={{ color: 'var(--status-error)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold" style={{ color: 'var(--status-error-text)' }}>
              Your trial has ended
            </p>
            <p className="mt-0.5 text-[12px] leading-relaxed" style={{ color: 'var(--status-error-text)' }}>
              Members can no longer access the club site. Upgrade to restore access.
            </p>
          </div>
          <Link
            href={`/${clubSlug}/admin?plan=1`}
            className="flex-shrink-0 rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors"
            style={{ color: 'var(--status-error-text)', border: '1px solid var(--status-error)', background: 'transparent' }}
          >
            Upgrade now
          </Link>
        </div>
      )}

      {/* Membership terms reminder */}
      {!termsReviewed && (
        <div className="flex items-start gap-3 rounded-[10px] border border-status-warning bg-status-warning-bg px-5 py-4">
          <svg className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-status-warning-text">Review your membership terms</p>
            <p className="mt-0.5 text-[12px] text-status-warning-text leading-relaxed">
              You&apos;re currently using the Focal Point default template. Review and update it before new members join.
            </p>
          </div>
          <Link
            href={`/${clubSlug}/admin/club-defaults#membership-terms`}
            className="flex-shrink-0 rounded-md px-3 py-1.5 text-[12px] font-medium text-status-warning-text border border-status-warning hover:bg-status-warning hover:text-white transition-colors"
          >
            Review now →
          </Link>
        </div>
      )}

      {/* Needs attention */}
      {attention.length > 0 && (
        <section>
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">Needs attention</h2>
          <div className="divide-y divide-border-subtle rounded-[10px] border border-status-warning bg-status-warning-bg">
            {attention.map((a, i) => (
              <div key={i} className="flex items-center justify-between gap-3 px-5 py-3">
                <p className="text-[14px] text-status-warning-text">{a.text}</p>
                <Link href={a.href} className="flex-shrink-0 text-[14px] font-medium text-status-warning-text underline">{a.cta} →</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Stat cards */}
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
        {stats.map(({ label, value, href, urgent }) => (
          <Link
            key={label}
            href={href}
            className={`rounded-[10px] border p-5 transition-colors ${
              urgent
                ? 'border-status-warning bg-status-warning-bg hover:bg-[#FFF5CC]'
                : 'border-border-default bg-surface-2 hover:bg-surface-1'
            }`}
          >
            <p className={`text-[36px] font-bold leading-none mb-1.5 ${urgent ? 'text-status-warning-text' : 'text-content-primary'}`}>
              {value}
            </p>
            <p className={`text-[13px] ${urgent ? 'text-status-warning-text' : 'text-content-secondary'}`}>
              {label}
            </p>
          </Link>
        ))}
      </div>

      {/* Two-column: competitions+actions | activity */}
      <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 300px' }}>

        {/* Left column */}
        <div className="space-y-6">

          {/* Active competitions */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">Active competitions</h2>
              <Link href={`/${clubSlug}/admin/competitions`} className="text-[13px] text-action-primary hover:underline transition-colors">
                View all →
              </Link>
            </div>

            {!activeCompetitions?.length ? (
              <div className="rounded-[10px] border border-border-default bg-surface-2 px-5 py-8 text-center">
                <p className="text-[13px] text-content-tertiary">No competitions currently open or in judging.</p>
                <Link href={`/${clubSlug}/admin/competitions?new=1`} className="mt-3 inline-block text-[13px] font-medium text-action-primary hover:underline">
                  Create one →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border-subtle rounded-[10px] border border-border-default bg-surface-2">
                {activeCompetitions.map(c => (
                  <Link
                    key={c.id}
                    href={`/${clubSlug}/admin/competitions/${c.id}`}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-surface-1 transition-colors"
                  >
                    <p className="text-[14px] font-semibold text-content-primary">{c.title}</p>
                    <div className="flex items-center gap-3">
                      {c.closes_at && (
                        <span className="text-[12px] text-content-tertiary">Closes {new Date(c.closes_at).toLocaleDateString(undefined, { timeZone: 'UTC' })}</span>
                      )}
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                        isScheduled(c.status, c.opens_at, clubTz)
                          ? 'bg-surface-1 text-content-secondary'
                          : c.status === 'open'
                            ? 'bg-status-success-bg text-status-success-text'
                            : 'bg-status-warning-bg text-status-warning-text'
                      }`}>
                        {displayStatus(c.status, c.opens_at, clubTz)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Quick Actions */}
          <section>
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map(({ label, href }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-2.5 rounded-[8px] border border-border-default bg-surface-2 px-4 py-2.5 text-[13px] text-content-primary hover:bg-surface-1 transition-colors"
                >
                  {label}
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right column — Recent Activity (collapsed by default), dues, plan */}
        <div className="space-y-6">
        <details className="group">
          <summary className="mb-3 flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">
            <span>Recent activity ({activityFeed.length})</span>
            <span className="text-[14px] normal-case tracking-normal text-action-primary group-open:hidden">Show</span>
            <span className="hidden text-[14px] normal-case tracking-normal text-action-primary group-open:inline">Hide</span>
          </summary>
          <div className="rounded-[10px] border border-border-default bg-surface-2 overflow-hidden">
            {activityFeed.length === 0 ? (
              <p className="px-4 py-6 text-center text-[14px] text-content-tertiary">No recent activity</p>
            ) : (
              activityFeed.map((item, i) => (
                <Link
                  key={i}
                  href={item.href}
                  className={`flex gap-3 px-4 py-3 hover:bg-surface-1 transition-colors items-start ${i < activityFeed.length - 1 ? 'border-b border-border-subtle' : ''}`}
                >
                  <span
                    className="mt-[7px] h-[7px] w-[7px] flex-shrink-0 rounded-full"
                    style={{ background: item.dot }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold leading-snug text-content-primary">{item.label}</span>
                    <span className="block text-[14px] text-content-secondary mt-0.5 truncate">{item.detail}</span>
                  </span>
                  <span className="flex-shrink-0 text-[14px] text-content-tertiary whitespace-nowrap">{item.time}</span>
                </Link>
              ))
            )}
          </div>
        </details>

        {/* Dues & payment methods */}
        <section>
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">Dues &amp; payment</h2>
          <div className="rounded-[10px] border border-border-default bg-surface-2 p-4">
            {duesFee == null && duesMethods.length === 0 ? (
              <p className="text-[14px] text-content-secondary">Dues aren&apos;t set up yet.</p>
            ) : (
              <>
                <p className="text-[15px] font-semibold text-content-primary">
                  {duesFee != null ? `$${duesFee} annual dues` : 'Annual dues not set'}
                </p>
                <p className="mt-0.5 text-[14px] text-content-secondary">
                  {duesMethods.length > 0
                    ? `Accepting ${duesMethods.map(m => METHOD_LABELS[m] ?? m).join(', ')}`
                    : 'No payment methods yet'}
                </p>
              </>
            )}
            <Link href={`/${clubSlug}/admin/dues-payment`} className="mt-3 inline-block text-[14px] font-medium text-action-primary hover:underline">
              {duesFee == null && duesMethods.length === 0 ? 'Set up dues →' : 'Manage dues →'}
            </Link>
          </div>
        </section>

        <PlanCard
          plan={clubRow?.plan ?? 'starter'}
          charity={clubRow?.charity ?? null}
          trialEndDate={trialDaysLeft !== null && trialDaysLeft > 0 ? trialEndDate : null}
          openOnLoad={openPlan === '1'}
        />
        </div>

      </div>
    </div>
  )
}
