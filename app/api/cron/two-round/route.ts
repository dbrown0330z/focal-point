import { wallClockNow } from '@/lib/time/wall-clock'
import { getClubTimezone } from '@/lib/club-timezone'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { advanceCompetitionToFinals } from '@/lib/judging/advance'
import { sendRound1Closed, sendRound2Open } from '@/lib/email/send'

// Runs daily (06:15 UTC) via Vercel Cron. Idempotent: reminders_sent.round1Closed / round2Opened.
//  1. Round 1 window has passed -> pick finalists, hold or open round 2, email judges and admins.
//  2. Round 2 open date reached -> open round 2, email judges and admins.
//  3. Round 2 close date passed -> end judging (status results_pending).

type Flags = { round1Closed?: boolean; round2Opened?: boolean; round2Closed?: boolean } & Record<string, unknown>
type Judge = { judge_name: string; judge_email: string; token: string }

function fmt(iso: string): string {
  return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = createServiceClient() as any
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? 'https://focalpointapp.com'

  const { data: comps, error } = await db.from('competitions')
    .select('id, club_id, title, status, current_round, judging_closes_at, round2_opens_at, round2_closes_at, reminders_sent, judge_tokens(judge_name, judge_email, token)')
    .eq('judging_rounds', 2)
    .in('status', ['judging', 'judging_on_hold'])
    .is('deleted_at', null)
  if (error || !comps) return NextResponse.json({ error: error?.message }, { status: 500 })

  const adminCache = new Map<string, { email: string; first: string }[]>()
  async function admins(clubId: string) {
    const hit = adminCache.get(clubId)
    if (hit) return hit
    const { data: ms } = await db.from('club_memberships').select('user_id')
      .eq('club_id', clubId).eq('role', 'admin').eq('membership_status', 'active')
    const out: { email: string; first: string }[] = []
    for (const m of (ms ?? []) as { user_id: string }[]) {
      const { data: prof } = await db.from('profiles').select('first_name').eq('id', m.user_id).maybeSingle()
      const { data: au } = await db.auth.admin.getUserById(m.user_id)
      if (au?.user?.email) out.push({ email: au.user.email, first: prof?.first_name ?? 'Admin' })
    }
    adminCache.set(clubId, out)
    return out
  }

  const actions: string[] = []
  for (const c of comps as { id: string; club_id: string; title: string; status: string; current_round: number | null
    judging_closes_at: string | null; round2_opens_at: string | null; round2_closes_at: string | null; reminders_sent: Flags | null; judge_tokens: Judge[] | null }[]) {
    const now = wallClockNow(await getClubTimezone(c.club_id)) // dates are stored as club wall clock
    const flags: Flags = c.reminders_sent ?? {}
    const judges = c.judge_tokens ?? []
    const round2Future = !!c.round2_opens_at && new Date(c.round2_opens_at) > now

    // 1. Round 1 closed
    if ((c.current_round ?? 1) === 1 && !flags.round1Closed && c.judging_closes_at && new Date(c.judging_closes_at) < now) {
      const res = await advanceCompetitionToFinals(db, c.id, null, { status: round2Future ? 'judging_on_hold' : 'judging' })
      if (res.error) { actions.push(`${c.title}: not advanced (${res.error})`); continue }
      const date = round2Future ? fmt(c.round2_opens_at!) : null
      for (const j of judges) {
        try { await sendRound1Closed({ to: j.judge_email, firstName: j.judge_name.split(' ')[0], competitionName: c.title, round2OpenDate: date, judgingUrl: `${origin}/judge/${j.token}` }) }
        catch (e) { console.error('round1Closed judge email failed', c.title, e) }
      }
      for (const a of await admins(c.club_id)) {
        try { await sendRound1Closed({ to: a.email, firstName: a.first, competitionName: c.title, round2OpenDate: date }) }
        catch (e) { console.error('round1Closed admin email failed', c.title, e) }
      }
      await db.from('competitions').update({ reminders_sent: { ...flags, round1Closed: true, round2Opened: !round2Future } }).eq('id', c.id)
      actions.push(`${c.title}: advanced to finals, ${res.finalists} finalists, round 2 ${round2Future ? 'scheduled' : 'open'}`)
      continue
    }

    // 2. Round 2 opens
    if (c.current_round === 2 && c.status === 'judging_on_hold' && flags.round1Closed && !flags.round2Opened && !round2Future) {
      await db.from('competitions').update({ status: 'judging', reminders_sent: { ...flags, round2Opened: true } }).eq('id', c.id)
      for (const j of judges) {
        try { await sendRound2Open({ to: j.judge_email, firstName: j.judge_name.split(' ')[0], competitionName: c.title, judgingUrl: `${origin}/judge/${j.token}` }) }
        catch (e) { console.error('round2Open judge email failed', c.title, e) }
      }
      for (const a of await admins(c.club_id)) {
        try { await sendRound2Open({ to: a.email, firstName: a.first, competitionName: c.title }) }
        catch (e) { console.error('round2Open admin email failed', c.title, e) }
      }
      actions.push(`${c.title}: round 2 opened`)
      continue
    }

    // 3. Round 2 closed: end judging, same status as the manual "end judging" button
    if (c.current_round === 2 && c.status === 'judging' && !flags.round2Closed && c.round2_closes_at && new Date(c.round2_closes_at) < now) {
      await db.from('competitions').update({ status: 'results_pending', reminders_sent: { ...flags, round2Closed: true } }).eq('id', c.id)
      actions.push(`${c.title}: round 2 closed, judging ended`)
    }
  }
  return NextResponse.json({ ok: true, processed: comps.length, actions })
}
