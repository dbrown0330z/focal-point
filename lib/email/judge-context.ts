import type { SupabaseClient } from '@supabase/supabase-js'
import { sendJudgeAssigned, sendJudgeInvitation } from './send'

// Competition dates are stored as club wall-clock strings, so format without timezone shifts.
function fmtDay(iso: string | null | undefined): string {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

function fmtTime(iso: string | null | undefined): string {
  const t = iso && iso.length > 10 ? iso.slice(11, 16) : ''
  if (!t || t === '00:00') return ''
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`
}

export type JudgeEmailContext = {
  competitionName:  string
  clubName:         string
  submissionWindow: string
  judgingOpenDate:  string
  judgingCloseDate: string
  eventDate:        string
  eventLocation:    string
  adminEmails:      string[]
}

/** Everything a judge email shows about a competition, plus the club's admin contacts. */
export async function loadJudgeEmailContext(
  supabase: SupabaseClient<any>,
  competitionId: string,
): Promise<JudgeEmailContext | null> {
  const { data: c } = await supabase
    .from('competitions')
    .select('club_id, title, opens_at, closes_at, judging_opens_at, judging_closes_at, results_at, results_reveal_mode, results_event_type, results_location_mode, results_location_venue')
    .eq('id', competitionId)
    .single()
  if (!c) return null

  const { data: club } = await supabase.from('club_settings').select('club_name').eq('club_id', c.club_id).maybeSingle()

  // Contacts: club admins first, then competition managers. Capped so the email stays tidy.
  const { data: members } = await supabase
    .from('club_memberships').select('user_id, role')
    .eq('club_id', c.club_id).eq('membership_status', 'active')
  const adminIds = (members ?? []).filter((m: { role: string }) => m.role === 'admin').map((m: { user_id: string }) => m.user_id)
  const memberIds = (members ?? []).map((m: { user_id: string }) => m.user_id)
  const { data: mgrs } = memberIds.length
    ? await supabase.from('profiles').select('id').in('id', memberIds).eq('perm_competition_manager', true)
    : { data: [] as { id: string }[] }
  const contactIds = Array.from(new Set([...adminIds, ...(mgrs ?? []).map((m: { id: string }) => m.id)])).slice(0, 5)
  const adminEmails: string[] = []
  for (const uid of contactIds) {
    const { data: u } = await supabase.auth.admin.getUserById(uid)
    if (u?.user?.email) adminEmails.push(u.user.email)
  }

  const subOpen = fmtDay(c.opens_at), subClose = fmtDay(c.closes_at)
  const hasEvent = !!c.results_at && c.results_reveal_mode !== 'auto-publish'
  const time = hasEvent ? fmtTime(c.results_at) : ''
  const eventDate = hasEvent
    ? `${c.results_event_type ? `${c.results_event_type}, ` : ''}${fmtDay(c.results_at)}${time ? ` at ${time}` : ''}`
    : ''
  const eventLocation = !hasEvent ? ''
    : c.results_location_mode === 'online' ? `Online${c.results_location_venue ? ` — ${c.results_location_venue}` : ''}`
    : c.results_location_mode === 'in-person' ? (c.results_location_venue ?? '')
    : 'To be confirmed'

  return {
    competitionName:  c.title,
    clubName:         club?.club_name ?? 'the club',
    submissionWindow: subOpen && subClose ? `${subOpen} — ${subClose}` : '',
    judgingOpenDate:  fmtDay(c.judging_opens_at) || '—',
    judgingCloseDate: fmtDay(c.judging_closes_at) || '—',
    eventDate, eventLocation, adminEmails,
  }
}

/** "You've been assigned" confirmation. Informational only: no link, no passcode. */
export async function notifyJudgeAssigned(
  supabase: SupabaseClient<any>,
  args: { competitionId: string; judgeEmail: string; judgeName: string },
) {
  if (!process.env.RESEND_API_KEY) return
  try {
    const ctx = await loadJudgeEmailContext(supabase, args.competitionId)
    if (!ctx) return
    await sendJudgeAssigned({ judgeEmail: args.judgeEmail, judgeFirstName: args.judgeName.split(' ')[0], ...ctx })
  } catch (err) {
    console.warn('Judge assignment email failed:', err)
  }
}

/** "Judging is open" email with link, passcode and dates. Marks the token as sent. */
export async function notifyJudgingOpen(
  supabase: SupabaseClient<any>,
  args: { competitionId: string; tokenId: string; origin: string },
): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) return false
  try {
    const { data: jt } = await supabase
      .from('judge_tokens').select('judge_name, judge_email, token, access_code, invitation_sent_at').eq('id', args.tokenId).single()
    if (!jt || jt.invitation_sent_at) return false
    const ctx = await loadJudgeEmailContext(supabase, args.competitionId)
    if (!ctx) return false
    await sendJudgeInvitation({
      judgeEmail: jt.judge_email, judgeFirstName: jt.judge_name.split(' ')[0], ...ctx,
      judgingUrl: `${args.origin}/judge/${jt.token}`, accessCode: jt.access_code ?? null,
    })
    await supabase.from('judge_tokens').update({ invitation_sent_at: new Date().toISOString() }).eq('id', args.tokenId)
    return true
  } catch (err) {
    console.warn('Judging-open email failed:', err)
    return false
  }
}
