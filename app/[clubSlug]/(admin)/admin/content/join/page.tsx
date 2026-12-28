import { createServiceClient } from '@/lib/supabase/service'
import { getClubContext } from '@/lib/club-context'
import JoinPageEditor, { type DuesSummary } from './JoinPageEditor'
import type { ManualMethod } from '@/app/[clubSlug]/(admin)/admin/dues-payment/actions'

export const dynamic = 'force-dynamic'

export default async function AdminJoinPage() {
  const admin    = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminAny = admin as any
  const ctx    = await getClubContext()
  const clubId = ctx?.clubId

  const [pageResult, settingsResult] = await Promise.all([
    clubId
      ? (adminAny.from('pages').select('id, content').eq('slug', 'join-renew').eq('club_id', clubId).maybeSingle() as Promise<{ data: { id: string; content: string | null } | null }>)
      : Promise.resolve({ data: null }),
    clubId
      ? admin.from('club_settings').select(
          'approval_mode, dues_annual_standard, dues_manual_methods, dues_cheque_payable_to, dues_cheque_mail_to, dues_etransfer_email, dues_paypal_link, dues_venmo_handle, dues_cashapp_handle, dues_zelle_contact'
        ).eq('club_id', clubId).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = settingsResult.data as any
  const enabledMethods = Array.from(new Set((s?.dues_manual_methods ?? []) as ManualMethod[]))
  const annualAmount   = s?.dues_annual_standard ? parseFloat(String(s.dues_annual_standard)) : null
  const approvalMode   = (s?.approval_mode ?? 'email_verification') as 'email_verification' | 'admin_approval'

  const defaultContent = approvalMode === 'admin_approval'
    ? [
        '<h2>Joining the club</h2>',
        '<p>Interested in becoming a member? Click <strong>Apply to join</strong> to get started — it only takes a few minutes.</p>',
        '<p>Once you submit your application, one of our admins will review it and reach out to you as soon as possible. You\'ll receive an email once your membership has been approved.</p>',
        '<h2>Renewing your membership</h2>',
        '<p>Current members can renew at any time using the <strong>Renew membership</strong> button. We recommend renewing before the new club season begins so you\'re all set for competitions, events, and everything else the year has in store.</p>',
      ].join('')
    : [
        '<h2>Joining the club</h2>',
        '<p>Interested in becoming a member? Click <strong>Apply to join</strong> to get started — it only takes a few minutes.</p>',
        '<p>After submitting your application, we\'ll send a confirmation email to the address you provided. Click the link to verify your account and your membership will be activated automatically.</p>',
        '<h2>Renewing your membership</h2>',
        '<p>Current members can renew at any time using the <strong>Renew membership</strong> button. We recommend renewing before the new club season begins so you\'re all set for competitions, events, and everything else the year has in store.</p>',
      ].join('')

  const duesSummary: DuesSummary = {
    annualAmount: annualAmount && annualAmount > 0 ? annualAmount : null,
    methods: enabledMethods,
    chequePayableTo:  s?.dues_cheque_payable_to  ?? null,
    chequeMail:       s?.dues_cheque_mail_to      ?? null,
    etransferEmail:   s?.dues_etransfer_email     ?? null,
    paypalLink:       s?.dues_paypal_link         ?? null,
    venmoHandle:      s?.dues_venmo_handle        ?? null,
    cashappHandle:    s?.dues_cashapp_handle      ?? null,
    zelleContact:     s?.dues_zelle_contact       ?? null,
  }

  return (
    <JoinPageEditor
      pageId={pageResult.data?.id ?? null}
      initialContent={pageResult.data?.content ?? defaultContent}
      clubSlug={ctx?.clubSlug ?? ''}
      duesSummary={duesSummary}
    />
  )
}
