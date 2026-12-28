import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { ClubLogo } from '@/components/layout/ClubLogo'
import OnboardingThemeProvider from '@/components/layout/OnboardingThemeProvider'

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  if (process.env.NODE_ENV !== 'development') {
    const { data: profile } = await supabase
      .from('profiles')
      .select('membership_status')
      .eq('id', user.id)
      .single()

    if (profile?.membership_status === 'active') redirect('/')
    if (profile?.membership_status !== 'approved') redirect('/')
  }

  // Header shows the club the member is joining, not Focal Point
  const service = createServiceClient()
  const { data: mem } = await service.from('club_memberships').select('club_id').eq('user_id', user.id).limit(1).maybeSingle()
  const { data: club } = mem?.club_id
    ? await (service.from('club_settings').select('club_name, logo_path').eq('club_id', mem.club_id).maybeSingle() as unknown as Promise<{ data: { club_name: string | null; logo_path: string | null } | null }>)
    : { data: null }
  const clubName = club?.club_name?.trim() || 'Your camera club'
  const logoUrl = club?.logo_path ?? null

  return (
    <OnboardingThemeProvider>
      <div className="dark min-h-screen bg-surface-0">
        <header className="border-b border-border-default bg-surface-2">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-8">
            {logoUrl && <ClubLogo url={logoUrl} name={clubName} height={32} maxWidth={120} />}
            <span className="font-[family-name:var(--font-lora)] text-base font-bold" style={{ color: 'var(--action-primary)' }}>
              {clubName}
            </span>
          </div>
        </header>
        <div className="mx-auto max-w-5xl px-8 py-12">
          {children}
        </div>
      </div>
    </OnboardingThemeProvider>
  )
}
