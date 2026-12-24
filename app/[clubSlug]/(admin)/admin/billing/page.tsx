import { redirect } from 'next/navigation'
import { requireClubSlug } from '@/lib/club-context'

// Plan & giving now lives on the dashboard.
export default async function BillingPage() {
  const clubSlug = await requireClubSlug()
  redirect(`/${clubSlug}/admin?plan=1`)
}
