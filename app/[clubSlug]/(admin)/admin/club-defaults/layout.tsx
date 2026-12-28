import { Box } from '@mui/material'
import { createServiceClient } from '@/lib/supabase/service'
import { getClubContext } from '@/lib/club-context'
import { ClubLogo } from '@/components/layout/ClubLogo'

export default async function ClubDefaultsLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getClubContext()
  const { data } = await createServiceClient()
    .from('club_settings')
    .select('club_name, logo_path')
    .eq('club_id', ctx?.clubId ?? '')
    .single()
  const logo = (data as { club_name?: string; logo_path?: string | null } | null)

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        {logo?.logo_path && <ClubLogo url={logo.logo_path} name={logo.club_name ?? 'Club logo'} height={56} maxWidth={200} />}
        <Box>
          <h1 className="text-[22px] font-bold tracking-[-0.015em] text-content-primary">Club Basics</h1>
          <p className="mt-1 text-sm text-content-secondary">Configure your club&apos;s core settings.</p>
        </Box>
      </Box>
      {children}
    </Box>
  )
}
