import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId, getClubContext } from '@/lib/club-context'
import { redirect } from 'next/navigation'
import { ensureProfile } from '@/lib/ensure-profile'
import MemberNav from '@/components/layout/MemberNav'
import GuestNav from '@/components/layout/GuestNav'
import GuestWelcomeBlock from '@/components/home/GuestWelcomeBlock'
import MemberThemeProvider from '@/components/layout/MemberThemeProvider'
import HomepageRenderer from '@/components/home/HomepageRenderer'
import WelcomeHeader from '@/components/home/WelcomeHeader'
import HomepageComingSoon from '@/components/home/HomepageComingSoon'
import DraftPreviewBanner from '@/components/layout/DraftPreviewBanner'
import MemberWelcomeGate from '@/components/layout/MemberWelcomeGate'
import NewMemberWelcomeGate from '@/components/layout/NewMemberWelcomeGate'
import { DEFAULT_BLOCKS, mergeBlocks, type ContentBlock } from '@/lib/homepage/types'
import { logout } from '@/app/(auth)/actions'
import { AppFooter } from '@/components/layout/AppFooter'

export const dynamic = 'force-dynamic'

export default async function ClubHomePage({
  params,
}: {
  params: Promise<{ clubSlug: string }>
}) {
  const { clubSlug } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // ── Guest (not logged in) ─────────────────────────────────────────────────
  if (!user) {
    const ctx = await getClubContext()
    const clubId = ctx?.clubId
    const admin = createServiceClient()
    const [{ data: clubSettings }] = await Promise.all([
      admin.from('club_settings').select('club_name, homepage_blocks').eq('club_id', clubId ?? '').single(),
    ])
    const clubName = clubSettings?.club_name?.trim() || 'Our Camera Club'
    const { data: joinRaw } = await (admin.from('club_settings')
      .select('approval_mode, join_open, membership_terms_source, membership_terms_content, membership_terms_file_path, logo_path, contact_email')
      .eq('club_id', clubId ?? '').maybeSingle() as unknown as Promise<{ data: {
        approval_mode: string | null; join_open: boolean | null; membership_terms_source: string | null
        membership_terms_content: string | null; membership_terms_file_path: string | null
        logo_path: string | null; contact_email: string | null
      } | null }>)
    const approvalMode = joinRaw?.approval_mode ?? 'email_verification'
    const joinOpen = joinRaw?.join_open ?? true
    const hasTerms = Boolean(
      joinRaw?.membership_terms_content ||
      (joinRaw?.membership_terms_source === 'custom' && joinRaw?.membership_terms_file_path)
    )
    const termsUrl = hasTerms ? `/${clubSlug}/terms` : null
    const saved: ContentBlock[] = (clubSettings?.homepage_blocks as ContentBlock[] | null) ?? DEFAULT_BLOCKS
    const blocks: ContentBlock[] = mergeBlocks(saved, DEFAULT_BLOCKS)
    const welcomeBlock = blocks.find(b => b.type === 'welcome')

    return (
      <MemberThemeProvider>
        <div className="flex min-h-screen flex-col">
          <GuestNav clubSlug={clubSlug} clubName={clubName} logoUrl={joinRaw?.logo_path ?? undefined} />
          {/* Welcome block: full-width, always pinned above all other content */}
          {welcomeBlock?.welcomeContent && (
            <GuestWelcomeBlock content={welcomeBlock.welcomeContent} clubSlug={clubSlug} clubName={clubName} approvalMode={approvalMode} termsUrl={termsUrl} joinOpen={joinOpen} contactEmail={joinRaw?.contact_email ?? null} />
          )}
          {/* Remaining blocks: constrained to max-w-6xl like the member view */}
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10">
            <HomepageRenderer
              blocks={blocks}
              clubName={clubName}
              clubId={clubId ?? ''}
              clubSlug={clubSlug}
              isGuest
            />
          </div>
          <AppFooter variant="app" />
        </div>
      </MemberThemeProvider>
    )
  }

  const clubId = await requireClubId()

  // Use service client for membership/settings to bypass RLS gaps on these tables.
  // Auth is already verified above via supabase.auth.getUser().
  const admin = createServiceClient()

  const [{ data: membership }, { data: profileRow }, { data: clubSettings }, { data: club }, { count: pendingCount }, { count: publishedPostsCount }] = await Promise.all([
    admin
      .from('club_memberships')
      .select('role, membership_status')
      .eq('user_id', user.id)
      .eq('club_id', clubId)
      .maybeSingle(),
    admin
      .from('profiles')
      .select('first_name, display_name, avatar_url')
      .eq('id', user.id)
      .single(),
    admin
      .from('club_settings')
      .select('club_name, logo_path, homepage_blocks, setup_complete')
      .eq('club_id', clubId)
      .single(),
    admin
      .from('clubs')
      .select('is_published')
      .eq('id', clubId)
      .single(),
    admin
      .from('club_memberships')
      .select('*', { count: 'exact', head: true })
      .eq('club_id', clubId)
      .eq('membership_status', 'pending'),
    admin
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('club_id', clubId)
      .not('published_at', 'is', null),
  ])

  if (!membership) redirect(`/${clubSlug}/login`)

  // Signed-in member whose profile row is missing (e.g. a club creator whose
  // auth account pre-dated the club). Recreate it rather than bouncing a valid
  // session to the login page.
  const profile = profileRow ?? await ensureProfile(user)
  if (!profile) redirect(`/${clubSlug}/login`)

  // Member just approved but hasn't completed onboarding
  if (membership.membership_status === 'approved') redirect('/onboarding/profile')

  const clubName = clubSettings?.club_name?.trim() || 'Focal Point'

  // ── Active member: render the club homepage ───────────────────────────────
  if (membership.membership_status === 'active' && membership.role) {
    const setupComplete = clubSettings?.setup_complete ?? true
    // Show coming-soon only until setup completes and the admin has saved/published a homepage
    // (or there are published posts). Once homepage_blocks exist, render them.
    const hasHomepage = Array.isArray(clubSettings?.homepage_blocks) && (clubSettings!.homepage_blocks as unknown[]).length > 0
    const hasContent = hasHomepage || (publishedPostsCount ?? 0) > 0
    const showComingSoon = !setupComplete || !hasContent

    // New club — setup not yet completed. Redirect admin to finish setup.
    if (!setupComplete && membership.role === 'admin') {
      redirect(`/${clubSlug}/setup`)
    }

    const isDraft = !club?.is_published && membership.role === 'admin'

    if (showComingSoon) {
      return (
        <MemberThemeProvider>
          <div className="flex min-h-screen flex-col">
            <MemberNav
              clubSlug={clubSlug}
              clubName={clubName}
              displayName={profile.display_name}
              email={user.email ?? ''}
              role={membership.role}
              avatarUrl={(profile as { avatar_url: string | null }).avatar_url ?? null}
              logoUrl={(clubSettings as { logo_path?: string | null } | null)?.logo_path ?? undefined}
              customPages={[]}
              customTabs={[]}
              pendingCount={0}
            />
            {isDraft && <DraftPreviewBanner clubSlug={clubSlug} />}
            {membership.role === 'admin' && <MemberWelcomeGate clubSlug={clubSlug} draft={!!isDraft} />}
            {membership.role === 'member' && <NewMemberWelcomeGate clubSlug={clubSlug} clubName={clubName} firstName={(profile as { first_name: string | null }).first_name || profile.display_name.split(' ')[0]} />}
            <div className="flex flex-1 flex-col items-start">
              <HomepageComingSoon clubName={clubName} clubSlug={clubSlug} />
            </div>
            <AppFooter variant="app" />
          </div>
        </MemberThemeProvider>
      )
    }

    const saved: ContentBlock[] = (clubSettings?.homepage_blocks as ContentBlock[] | null) ?? DEFAULT_BLOCKS
    const blocks: ContentBlock[] = mergeBlocks(saved, DEFAULT_BLOCKS)

    const [{ data: customPages }, { data: customTabs }] = await Promise.all([
      admin
        .from('nav_custom_pages')
        .select('id, title, slug, parent_system, tab_id, page_type, external_url, visibility, sort_order')
        .eq('club_id', clubId)
        .eq('status', 'published')
        .neq('visibility', 'hidden')
        .order('sort_order'),
      admin
        .from('nav_custom_tabs')
        .select('id, name, slug, sort_order')
        .eq('club_id', clubId)
        .order('sort_order'),
    ])

    return (
      <MemberThemeProvider>
        <div className="flex min-h-screen flex-col">
          <MemberNav
            clubSlug={clubSlug}
            clubName={clubName}
            displayName={profile.display_name}
            email={user.email ?? ''}
            role={membership.role}
            avatarUrl={(profile as { avatar_url: string | null }).avatar_url ?? null}
              logoUrl={(clubSettings as { logo_path?: string | null } | null)?.logo_path ?? undefined}
            customPages={customPages ?? []}
            customTabs={customTabs ?? []}
            pendingCount={pendingCount ?? 0}
          />
          {isDraft && <DraftPreviewBanner clubSlug={clubSlug} />}
            {membership.role === 'admin' && <MemberWelcomeGate clubSlug={clubSlug} draft={!!isDraft} />}
            {membership.role === 'member' && <NewMemberWelcomeGate clubSlug={clubSlug} clubName={clubName} firstName={(profile as { first_name: string | null }).first_name || profile.display_name.split(' ')[0]} />}
          <WelcomeHeader
            firstName={(profile as { first_name: string | null }).first_name || profile.display_name.split(' ')[0]}
            userId={user.id}
            clubId={clubId}
          />
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10">
            <HomepageRenderer blocks={blocks} clubName={clubName} clubId={clubId} clubSlug={clubSlug} />
          </div>
          <AppFooter variant="app" />
        </div>
      </MemberThemeProvider>
    )
  }

  if (membership.membership_status === 'expired') {
    return <ExpiredPage displayName={profile.display_name} />
  }

  // pending / unknown
  return <PendingPage displayName={profile.display_name} />
}

function PendingPage({ displayName }: { displayName?: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="max-w-sm">
        <h1 className="text-2xl font-semibold text-content-primary">
          Hi{displayName ? `, ${displayName}` : ''}
        </h1>
        <p className="mt-3 text-content-secondary">
          Your application is being reviewed by a club admin. We'll be in touch once you've been approved.
        </p>
        <form action={logout} className="mt-6">
          <button type="submit" className="text-sm text-content-tertiary hover:text-content-secondary hover:underline">
            Log out
          </button>
        </form>
      </div>
    </main>
  )
}

function ExpiredPage({ displayName }: { displayName?: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="max-w-sm">
        <h1 className="text-2xl font-semibold text-content-primary">
          Hi{displayName ? `, ${displayName}` : ''}
        </h1>
        <p className="mt-3 text-content-secondary">
          Your membership has expired. Please contact a club admin to renew.
        </p>
        <form action={logout} className="mt-6">
          <button type="submit" className="text-sm text-content-tertiary hover:text-content-secondary hover:underline">
            Log out
          </button>
        </form>
      </div>
    </main>
  )
}
