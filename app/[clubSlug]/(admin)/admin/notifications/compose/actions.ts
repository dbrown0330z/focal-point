'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getResend } from '@/lib/email/client'
import { requireClubId } from '@/lib/club-context'

export type SendResult =
  | { ok: true;  recipientCount: number }
  | { ok: false; error: string }

export async function sendNotification(args: {
  subject:    string
  htmlBody:   string
  toOption:   'all_active' | 'all_members' | 'custom'
  customIds?: string[]
}): Promise<SendResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not authenticated' }

  // ── Resolve recipients (strictly this club's memberships) ────────────────────
  const clubId = await requireClubId()
  const svc = createServiceClient()

  // Caller must be an active admin of THIS club
  const { data: callerMembership } = await svc
    .from('club_memberships')
    .select('role')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('membership_status', 'active')
    .maybeSingle()
  if (callerMembership?.role !== 'admin') return { ok: false, error: 'Not authorised' }

  let mq = svc.from('club_memberships').select('user_id').eq('club_id', clubId)
  if (args.toOption === 'all_active') {
    mq = mq.eq('membership_status', 'active')
  } else if (args.toOption === 'all_members') {
    mq = mq.in('membership_status', ['active', 'expired', 'paused', 'complimentary'])
  } else {
    if (!args.customIds?.length) return { ok: false, error: 'No recipients selected' }
    mq = mq.in('user_id', args.customIds)
  }
  const { data: clubRows, error: memErr } = await mq
  if (memErr) return { ok: false, error: memErr.message }

  const query = svc
    .from('profiles')
    .select('id')
    .in('id', (clubRows ?? []).map(r => r.user_id as string))

  const { data: profileRows, error: profileErr } = await query
  if (profileErr) return { ok: false, error: profileErr.message }

  // Fetch emails separately (auth.users not exposed through profiles directly)
  const recipientIds = (profileRows ?? []).map(p => p.id)
  if (recipientIds.length === 0) return { ok: false, error: 'No matching recipients found' }

  // Use service role to read auth emails
  const service = svc

  // Build email list from profiles joined to auth via admin API
  const emailList: string[] = []
  for (const id of recipientIds) {
    const { data } = await service.auth.admin.getUserById(id)
    const email = data.user?.email
    if (email) emailList.push(email)
  }

  if (emailList.length === 0) return { ok: false, error: 'No email addresses found for recipients' }

  // ── Get club settings for from address ───────────────────────────────────────
  const { data: settings } = await supabase
    .from('club_settings')
    .select('club_name, from_email')
    .eq('club_id', clubId)
    .single()

  const clubName  = settings?.club_name  ?? 'Your Camera Club'
  const fromEmail = settings?.from_email?.trim()
  const fromAddress = fromEmail
    ? `${clubName} <${fromEmail}>`
    : `${clubName} <notifications@${process.env.NEXT_PUBLIC_APP_DOMAIN ?? 'focalpointhq.com'}>`

  // ── Send via Resend ───────────────────────────────────────────────────────────
  // One email per recipient (each sees only their own address), in batches of 100.
  // From shows the club name; replies go to the person who sent the message.
  const resend = getResend()
  const BATCH = 100
  const replyTo = user.email ?? fromEmail
  for (let i = 0; i < emailList.length; i += BATCH) {
    const chunk = emailList.slice(i, i + BATCH)
    const { error: sendErr } = await resend.batch.send(
      chunk.map(to => ({
        from:    fromAddress,
        to:      [to],
        subject: args.subject,
        html:    args.htmlBody,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }))
    )
    if (sendErr) return { ok: false, error: `Send failed: ${sendErr.message}` }
  }

  // ── Log to sent_messages ──────────────────────────────────────────────────────
  const sentToLabel =
    args.toOption === 'all_active'   ? `All active members (${emailList.length})` :
    args.toOption === 'all_members'  ? `All members (${emailList.length})` :
                                       `${emailList.length} selected member${emailList.length === 1 ? '' : 's'}`

  await service.from('sent_messages').insert({
    club_id:          clubId,
    sent_by:          user.id,
    subject:          args.subject,
    html_body:        args.htmlBody,
    sent_to:          sentToLabel,
    recipient_count:  emailList.length,
  })

  revalidatePath('/admin/notifications')
  return { ok: true, recipientCount: emailList.length }
}
