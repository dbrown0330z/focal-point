import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import AdminThemeProvider from '@/components/layout/AdminThemeProvider'
import AdminShell from '@/components/admin/AdminShell'
import { getClubContext } from '@/lib/club-context'
import DraftBanner from '@/components/admin/DraftBanner'
import { AppFooter } from '@/components/layout/AppFooter'
import type { Metadata } from 'next'
import { ADMIN_ICONS } from '@/lib/brand/icons'

// Admin screens use the outline aperture in the browser tab.
export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getClubContext()
  return { title: `${ctx?.clubName ?? 'Focal Point'} - Admin`, icons: ADMIN_ICONS }
}

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ clubSlug: string }>
}) {
  const { clubSlug } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const admin = createServiceClient()

  if (!user) redirect(`/${clubSlug}/login`)

  const clubId = await requireClubId()

  const [
    { data: membership },
    { data: club },
    { count: competitionCount },
    { count: postCount },
    { data: settings },
    { data: contentPages },
    { count: customPageCount },
    { count: customTabCount },
  ] = await Promise.all([
    admin.from('club_memberships').select('role').eq('user_id', user.id).eq('club_id', clubId).maybeSingle(),
    admin.from('clubs').select('is_published, dues_mode').eq('id', clubId).single(),
    admin.from('competitions').select('id', { count: 'exact', head: true }).eq('club_id', clubId).is('deleted_at', null),
    admin.from('posts').select('id', { count: 'exact', head: true }).eq('club_id', clubId),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (admin as any).from('club_settings')
      .select('club_name, club_location, contact_email, page_visibility, homepage_blocks, setup_touched')
      .eq('club_id', clubId).maybeSingle() as Promise<{ data: {
        club_name: string | null
        club_location: string | null
        contact_email: string | null
        page_visibility: Record<string, unknown> | null
        homepage_blocks: unknown[] | null
        setup_touched: string[] | null
      } | null }>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (admin as any).from('pages').select('slug, content')
      .eq('club_id', clubId).in('slug', ['about', 'join-renew']) as Promise<{ data: { slug: string; content: string | null }[] | null }>,
    admin.from('nav_custom_pages').select('id', { count: 'exact', head: true }).eq('club_id', clubId),
    admin.from('nav_custom_tabs').select('id', { count: 'exact', head: true }).eq('club_id', clubId),
  ])

  if (membership?.role !== 'admin') redirect(`/${clubSlug}`)

  // ── Setup checklist completion, derived from saved data ──────────────────────
  const hasText      = (v: string | null | undefined) => !!v && v.trim().length > 0
  const pageSaved    = (slug: string) => (contentPages ?? []).some(p => p.slug === slug && hasText(p.content))
  const touched      = (step: string) => (settings?.setup_touched ?? []).includes(step)
  const hasBasics    = touched('basics') || (hasText(settings?.club_name) && hasText(settings?.club_location) && hasText(settings?.contact_email))
  const hasSitePages = touched('site-pages') || (customPageCount ?? 0) > 0
    || (customTabCount ?? 0) > 0
    || Object.keys(settings?.page_visibility ?? {}).length > 0
    || settings?.homepage_blocks != null

  const draftBanner = !club?.is_published ? (
    <DraftBanner checklist={{
      clubSlug,
      duesModeOk:     !!club?.dues_mode,
      hasCompetition: (competitionCount ?? 0) > 0,
      hasPost:        (postCount ?? 0) > 0,
      hasBasics,
      hasSitePages,
      hasAboutPage:   touched('about') || pageSaved('about'),
      hasJoinPage:    touched('join') || pageSaved('join-renew'),
    }} />
  ) : null

  // Club name shown at the top of the admin sidebar
  const sidebarClubName = settings?.club_name?.trim() || (await getClubContext())?.clubName || 'Your club'

  return (
    <AdminThemeProvider>
      <AdminShell clubSlug={clubSlug} clubName={sidebarClubName} banner={draftBanner} footer={<AppFooter variant="admin" />}>
        {children}
      </AdminShell>
    </AdminThemeProvider>
  )
}
