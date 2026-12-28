// ─── Email templates ──────────────────────────────────────────────────────────
// All templates return { subject, html } for use with Resend.

// ─── Shared wrapper ───────────────────────────────────────────────────────────

function base(body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 15px; line-height: 1.65; color: #1A1A1A; background: #F5F5F5; margin: 0; padding: 0; }
    .wrap { max-width: 560px; margin: 40px auto; background: #fff; border-radius: 10px; border: 1px solid #E0E0E0; overflow: hidden; }
    .body { padding: 36px 40px; }
    .footer { padding: 16px 40px; background: #F5F5F5; border-top: 1px solid #E8E8E8; font-size: 12px; color: #A0A0A0; }
    a { color: #1A6FC4; }
    .btn { display: inline-block; margin: 20px 0 8px; padding: 11px 22px; background: #1A6FC4; color: #fff !important; border-radius: 7px; font-weight: 600; font-size: 14px; text-decoration: none; }
    .warning { background: #FFFBE6; border: 1px solid #F0D060; border-radius: 7px; padding: 14px 18px; margin: 18px 0; font-size: 14px; color: #6B5000; }
    .reason { padding: 14px 18px; background: #F5F5F5; border-radius: 7px; font-size: 14px; color: #525252; font-style: italic; margin: 14px 0; }
    ul, ol { font-size: 15px; line-height: 2; color: #1A1A1A; }
    table.info { margin: 18px 0; border-collapse: collapse; font-size: 14px; }
    table.info td { padding: 3px 16px 3px 0; }
    table.info td:first-child { color: #737373; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="body">${body}</div>
    <div class="footer">Sent by Focal Point · You're receiving this because you're a member or applicant.</div>
  </div>
</body>
</html>`
}

// ─── Member: application approved ────────────────────────────────────────────

export function memberApproved(args: {
  firstName:     string
  clubName:      string
  onboardingUrl: string
  adminEmail?:   string
}): { subject: string; html: string } {
  return {
    subject: `You're approved for ${args.clubName} — let's get you set up`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Great news — your application to join <strong>${args.clubName}</strong> has been approved.</p>
      <p>You're just two steps away from full membership:</p>
      <ol>
        <li>Finish setting up your profile</li>
        <li>Pay your annual dues</li>
      </ol>
      <a href="${args.onboardingUrl}" class="btn">Complete your membership →</a>
      ${args.adminEmail ? `<p style="font-size:13px;color:#737373">Questions? Reach us at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Member: application rejected ────────────────────────────────────────────

export function memberRejected(args: {
  firstName:   string
  clubName:    string
  reason:      string
  adminEmail?: string
}): { subject: string; html: string } {
  return {
    subject: `Your ${args.clubName} application`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Thank you for your interest in <strong>${args.clubName}</strong>. After reviewing your application, we aren't able to offer membership at this time.</p>
      <div class="reason">${args.reason}</div>
      ${args.adminEmail ? `<p>If you'd like to discuss this further, reach out at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Member: welcome (payment confirmed / free club activated) ────────────────

export function memberWelcome(args: {
  firstName:       string
  clubName:        string
  interests:       string[]
  profileUrl:      string
  adminEmail?:     string
  presidentEmail?: string
}): { subject: string; html: string } {
  const interestLine = args.interests.length > 0
    ? `<p>We've noted your interest in ${args.interests.slice(0, 2).join(' and ')} — keep an eye on upcoming competitions.</p>`
    : ''
  const contactEmail = args.presidentEmail ?? args.adminEmail
  return {
    subject: `Welcome to ${args.clubName} — you're officially in`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Your membership is confirmed. Welcome to <strong>${args.clubName}</strong> — we're glad you're here.</p>
      ${interestLine}
      <p>Here's what's waiting for you:</p>
      <ul>
        <li><strong>Calendar</strong> — check upcoming meetings, events, and field trips so you never miss what the club has going on</li>
        <li><strong>Competitions</strong> — see when the next competition opens for submissions and browse results from past competitions to get a feel for the standard</li>
        <li><strong>Image library</strong> — upload images any time so they're ready to submit when a competition opens</li>
        <li><strong>Member directory</strong> — meet your fellow members, see what cameras they shoot with, and find photographers with similar interests</li>
      </ul>
      <a href="${args.profileUrl}" class="btn">Go to your profile →</a>
      ${contactEmail ? `<p style="font-size:13px;color:#737373">Any questions? Reach out at <a href="mailto:${contactEmail}">${contactEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">Your friends at ${args.clubName}</p>
    `),
  }
}

// ─── Member: suspended ────────────────────────────────────────────────────────

export function memberSuspended(args: {
  firstName:   string
  clubName:    string
  adminEmail?: string
}): { subject: string; html: string } {
  return {
    subject: `Your ${args.clubName} membership has been suspended`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Your <strong>${args.clubName}</strong> membership has been temporarily suspended. You won't be able to access the site while your account is on hold.</p>
      ${args.adminEmail ? `<p>If you think this is a mistake, please contact us at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Member: banned / terminated ─────────────────────────────────────────────

export function memberBanned(args: {
  firstName:   string
  clubName:    string
  adminEmail?: string
}): { subject: string; html: string } {
  return {
    subject: `Your ${args.clubName} membership has been terminated`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Your <strong>${args.clubName}</strong> membership has been terminated.</p>
      ${args.adminEmail ? `<p>If you believe this is an error, contact us at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Member: login email changed by admin ────────────────────────────────────

export function memberEmailChanged(args: {
  firstName:   string
  oldEmail:    string
  newEmail:    string
  clubName:    string
  adminEmail?: string
}): { subject: string; html: string } {
  return {
    subject: `Your sign-in email has been updated`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>The email address on your <strong>${args.clubName}</strong> account has been changed by an administrator.</p>
      <table class="info">
        <tr><td>Previous email</td><td>${args.oldEmail}</td></tr>
        <tr><td>New email</td><td><strong>${args.newEmail}</strong></td></tr>
      </table>
      <p>Use <strong>${args.newEmail}</strong> to log in from now on.</p>
      <div class="warning">Wasn't expecting this? Contact your club administrator right away${args.adminEmail ? ` at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>` : ''}.</div>
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Member: competition cancelled ───────────────────────────────────────────

export function memberCancellationNotification(args: {
  memberFirstName:     string
  competitionName:     string
  cancellationReason:  string
  clubName:            string
  adminEmail?:         string
}): { subject: string; html: string } {
  return {
    subject: `${args.competitionName} has been cancelled`,
    html: base(`
      <p>Hi ${args.memberFirstName},</p>
      <p><strong>${args.competitionName}</strong> has been cancelled.</p>
      <div class="reason">${args.cancellationReason}</div>
      <p>Any images you submitted have been returned to your entry pool — you're free to enter them in future competitions.</p>
      ${args.adminEmail ? `<p>Questions? Contact the club at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Admin: new membership application ───────────────────────────────────────

export function adminNewApplication(args: {
  adminEmail:     string
  adminFirstName: string
  applicantName:  string
  applicantEmail: string
  appliedDate:    string
  clubName:       string
  reviewUrl:      string
}): { subject: string; html: string } {
  return {
    subject: `New membership application — ${args.applicantName}`,
    html: base(`
      <p><strong>${args.applicantName}</strong> (${args.applicantEmail}) has applied for membership in <strong>${args.clubName}</strong>.</p>
      <table class="info">
        <tr><td>Applied</td><td>${args.appliedDate}</td></tr>
      </table>
      <p>Click the button below to review their application and approve or decline their request. If you aren't already signed in you'll be prompted to do so first.</p>
      <a href="${args.reviewUrl}" class="btn">Review application →</a>
    `),
  }
}

// ─── Admin: new application (email-verification mode — informational) ─────────

export function adminNewApplicationInfo(args: {
  adminEmail:     string
  adminFirstName: string
  applicantName:  string
  applicantEmail: string
  appliedDate:    string
  clubName:       string
  membersUrl:     string
}): { subject: string; html: string } {
  return {
    subject: `Membership application received — ${args.applicantName}`,
    html: base(`
      <p><strong>${args.applicantName}</strong> (${args.applicantEmail}) has applied for membership in <strong>${args.clubName}</strong>.</p>
      <table class="info">
        <tr><td>Applied</td><td>${args.appliedDate}</td></tr>
      </table>
      <p>They've been sent a verification email. Once they confirm their address their membership will be automatically activated — no action is required from you.</p>
      <a href="${args.membersUrl}" class="btn">View members →</a>
    `),
  }
}

// ─── Admin: new active member ─────────────────────────────────────────────────

export function adminNewActiveMember(args: {
  adminEmail:     string
  adminFirstName: string
  memberName:     string
  clubName:       string
  memberUrl:      string
}): { subject: string; html: string } {
  return {
    subject: `New active member — ${args.memberName}`,
    html: base(`
      <p><strong>${args.memberName}</strong> has completed their membership setup and is now active in <strong>${args.clubName}</strong>.</p>
      <a href="${args.memberUrl}" class="btn">View member profile →</a>
    `),
  }
}

// ─── Admin: payment link expired ─────────────────────────────────────────────

export function adminPaymentLinkExpired(args: {
  memberName:    string
  approvalDate:  string
  memberUrl:     string
}): { subject: string; html: string } {
  return {
    subject: `Membership payment not completed — ${args.memberName}`,
    html: base(`
      <p><strong>${args.memberName}</strong> was approved on ${args.approvalDate} but has not completed payment. Their payment link has expired.</p>
      <p>You can resend a new payment link from their profile.</p>
      <a href="${args.memberUrl}" class="btn">View member →</a>
    `),
  }
}

// ─── Admin: 7 days before judging window opens ────────────────────────────────

export function adminReminder7Day(args: {
  adminEmail:       string
  adminFirstName:   string
  competitionName:  string
  judgingOpenDate:  string
  detailPageUrl:    string
}): { subject: string; html: string } {
  return {
    subject: `Assign a judge — ${args.competitionName} opens in 7 days`,
    html: base(`
      <p>The judging window for <strong>${args.competitionName}</strong> opens on ${args.judgingOpenDate}. No judge has been assigned yet.</p>
      <p>A judge must be in place before the window opens or judging will be put on hold.</p>
      <a href="${args.detailPageUrl}" class="btn">Assign judge →</a>
    `),
  }
}

// ─── Admin: 1 day before judging window opens ─────────────────────────────────

export function adminReminder1Day(args: {
  adminEmail:       string
  adminFirstName:   string
  competitionName:  string
  judgingOpenDate:  string
  detailPageUrl:    string
}): { subject: string; html: string } {
  return {
    subject: `${args.competitionName} judging opens tomorrow — no judge assigned`,
    html: base(`
      <p>The judging window for <strong>${args.competitionName}</strong> opens tomorrow. No judge has been assigned.</p>
      <p>Without a judge in place, judging cannot begin and the competition will go on hold.</p>
      <a href="${args.detailPageUrl}" class="btn">Assign judge today →</a>
    `),
  }
}

// ─── Admin: judging window opens, still no judge ──────────────────────────────

export function adminReminderOnOpen(args: {
  adminEmail:       string
  adminFirstName:   string
  competitionName:  string
  detailPageUrl:    string
}): { subject: string; html: string } {
  return {
    subject: `${args.competitionName} is on hold — judge required`,
    html: base(`
      <p>The judging window for <strong>${args.competitionName}</strong> opened today but no judge has been assigned. The competition is currently on hold.</p>
      <p>Members are waiting for results. Please assign a judge as soon as possible — they'll receive their invitation automatically.</p>
      <a href="${args.detailPageUrl}" class="btn">Assign judge now →</a>
    `),
  }
}

// ─── Admin: daily follow-up while judging is on hold ─────────────────────────

export function adminReminderFollowUp(args: {
  adminEmail:       string
  adminFirstName:   string
  competitionName:  string
  daysOnHold:       number
  detailPageUrl:    string
}): { subject: string; html: string } {
  return {
    subject: `Still on hold — ${args.competitionName}`,
    html: base(`
      <p><strong>${args.competitionName}</strong> has been on hold for ${args.daysOnHold} ${args.daysOnHold === 1 ? 'day' : 'days'}. No judge has been assigned.</p>
      <a href="${args.detailPageUrl}" class="btn">Assign judge now →</a>
    `),
  }
}

// ─── Judge: shared pieces ─────────────────────────────────────────────────────

type JudgeCompInfo = {
  judgeFirstName:   string
  competitionName:  string
  clubName:         string
  judgingOpenDate:  string
  judgingCloseDate: string
  submissionWindow?: string
  eventDate?:       string
  eventLocation?:   string
  adminEmails?:     string[]
}

function adminContactLine(emails?: string[]): string {
  if (!emails || emails.length === 0) return ''
  const links = emails.map(e => `<a href="mailto:${e}">${e}</a>`).join(', ')
  return `<p style="font-size:13px;color:#737373">Questions or problems? Contact the club at ${links}.</p>`
}

function eventRows(a: JudgeCompInfo): string {
  return [
    a.eventDate     ? `<tr><td>Results event</td><td>${a.eventDate}</td></tr>` : '',
    a.eventLocation ? `<tr><td>Location</td><td>${a.eventLocation}</td></tr>` : '',
  ].join('')
}

// ─── Judge: assigned (confirmation only — no link or passcode yet) ────────────

export function judgeAssigned(args: JudgeCompInfo): { subject: string; html: string } {
  return {
    subject: `You've been assigned to judge — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.judgeFirstName},</p>
      <p>Thank you for agreeing to judge <strong>${args.competitionName}</strong> for ${args.clubName}. This is just a note to confirm you've been added. There's nothing you need to do right now.</p>
      <table class="info">
        ${args.submissionWindow ? `<tr><td>Submission window</td><td>${args.submissionWindow}</td></tr>` : ''}
        <tr><td>Judging window</td><td>${args.judgingOpenDate} — ${args.judgingCloseDate}</td></tr>
        ${eventRows(args)}
      </table>
      <p>You don't need an account. When judging opens on ${args.judgingOpenDate}, we'll email you a link and passcode to the judging area.</p>
      <p style="font-size:13px;color:#737373">If you've been added by mistake, please let the club know (just reply to this email).</p>
      ${adminContactLine(args.adminEmails)}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Judge: judging is open (link + passcode) ─────────────────────────────────

export function judgeInvitation(args: JudgeCompInfo & {
  judgingUrl: string
  accessCode: string | null
}): { subject: string; html: string } {
  return {
    subject: `Judging is open — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.judgeFirstName},</p>
      <p>Judging for <strong>${args.competitionName}</strong> (${args.clubName}) is now open. Thank you for lending your eye.</p>
      <table class="info">
        <tr><td>Judging window</td><td><strong>${args.judgingOpenDate} — ${args.judgingCloseDate}</strong></td></tr>
        ${eventRows(args)}
        ${args.accessCode ? `<tr><td>Passcode</td><td><strong style="font-family:monospace;font-size:18px;letter-spacing:2px">${args.accessCode}</strong></td></tr>` : ''}
      </table>
      <a href="${args.judgingUrl}" class="btn">Access judging area →</a>
      <p style="font-size:13px;color:#737373">Open the link and enter your passcode when asked. You don't need an account. The link stops working when the judging window closes.</p>
      ${adminContactLine(args.adminEmails)}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Judge: reminder 1 day before close ──────────────────────────────────────

export function judgeReminder1Day(args: {
  judgeFirstName:   string
  competitionName:  string
  judgingCloseDate: string
  judgingUrl:       string
  clubName:         string
  adminEmail?:      string
}): { subject: string; html: string } {
  return {
    subject: `Judging closes tomorrow — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.judgeFirstName},</p>
      <p>A reminder that your judging window for <strong>${args.competitionName}</strong> closes tomorrow, ${args.judgingCloseDate}.</p>
      <p>Please make sure all scores are submitted before midnight. Your access link will expire at that time.</p>
      <a href="${args.judgingUrl}" class="btn">Return to judging →</a>
      ${args.adminEmail ? `<p style="font-size:13px;color:#737373">Questions? Contact the club at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
    `),
  }
}

// ─── Judge: reminder on closing day ──────────────────────────────────────────

export function judgeReminderClosingDay(args: {
  judgeFirstName:   string
  competitionName:  string
  judgingCloseDate: string
  judgingUrl:       string
  clubName:         string
  adminEmail?:      string
}): { subject: string; html: string } {
  return {
    subject: `Last day to submit scores — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.judgeFirstName},</p>
      <p>Your judging window for <strong>${args.competitionName}</strong> closes tonight at midnight. Please submit any remaining scores before your link expires.</p>
      <a href="${args.judgingUrl}" class="btn">Return to judging →</a>
      ${args.adminEmail ? `<p style="font-size:13px;color:#737373">Questions? Contact the club at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
    `),
  }
}

// ─── Judge: competition cancelled ────────────────────────────────────────────

export function judgeCancellationNotification(args: {
  judgeFirstName:   string
  competitionName:  string
  clubName:         string
  adminEmail?:      string
}): { subject: string; html: string } {
  return {
    subject: `${args.competitionName} has been cancelled`,
    html: base(`
      <p>Hi ${args.judgeFirstName},</p>
      <p><strong>${args.competitionName}</strong> has been cancelled by the club. Your judging link has been deactivated.</p>
      <p>Thank you for your time — we hope to work with you again soon.</p>
      ${args.adminEmail ? `<p style="font-size:13px;color:#737373">If you have any questions, contact the club at <a href="mailto:${args.adminEmail}">${args.adminEmail}</a>.</p>` : ''}
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Admin: judge DQ notification ────────────────────────────────────────────

export function adminJudgeDQ(args: {
  adminFirstName:  string
  judgeName:       string
  imageTitle:      string
  competitionName: string
  clubName:        string
  reason:          string
  reviewUrl:       string
}): { subject: string; html: string } {
  return {
    subject: `Image disqualified by judge — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.adminFirstName},</p>
      <p>Judge <strong>${args.judgeName}</strong> has disqualified an entry in <strong>${args.competitionName}</strong>.</p>
      <table class="info">
        <tr><td>Image</td><td><strong>${args.imageTitle}</strong></td></tr>
        <tr><td>Judge</td><td>${args.judgeName}</td></tr>
      </table>
      <p><strong>Reason provided:</strong></p>
      <div class="reason">${args.reason}</div>
      <p>You can review and manage competition entries from the admin portal.</p>
      <a href="${args.reviewUrl}" class="btn">Review in admin portal →</a>
      <p style="font-size:13px;color:#737373">— ${args.clubName}</p>
    `),
  }
}

// ─── Club signup: email verification / welcome ────────────────────────────────

export function clubSignupVerification(args: {
  firstName:   string
  clubName:    string
  verifyUrl:   string
}): { subject: string; html: string } {
  return {
    subject: `Welcome to Focal Point — let's get ${args.clubName} set up`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>We're glad you're here. You're one click away from having a proper digital home for <strong>${args.clubName}</strong> — and your free 60-day trial starts the moment you do.</p>
      <p>Here's what you're about to unlock:</p>
      <ul>
        <li><strong>Online competitions</strong> — run your monthly competitions end-to-end, with a judging portal your judges can access without creating an account</li>
        <li><strong>Member image library</strong> — members upload their work any time; it's ready to submit when a competition opens</li>
        <li><strong>Automated results</strong> — scores, standings, and awards published the moment judging closes</li>
        <li><strong>Club website</strong> — a public-facing home for your club, no web developer required</li>
        <li><strong>Members, calendar, and more</strong> — everything in one place, nothing to stitch together</li>
      </ul>
      <p>The whole setup takes about five minutes. Click the button below to verify your email and begin:</p>
      <a href="${args.verifyUrl}" class="btn">Begin your club setup →</a>
      <p style="font-size:13px;color:#737373">This link expires in 24 hours. If you didn't request a Focal Point trial, you can safely ignore this email.</p>
      <p style="font-size:13px;color:#737373">— The Focal Point team</p>
    `),
  }
}

// ─── Two-round judging: round 1 closed / round 2 open ────────────────────────

export function round1Closed(args: {
  firstName:       string
  competitionName: string
  round2OpenDate:  string | null // null when round 2 is already open
  judgingUrl?:     string        // judges only
}): { subject: string; html: string } {
  const when = args.round2OpenDate ? `Round 2 opens on <strong>${args.round2OpenDate}</strong>.` : 'Round 2 is open now.'
  return {
    subject: `Round 1 is closed — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Round 1 of judging for <strong>${args.competitionName}</strong> is now closed. The finalists have been chosen. ${when}</p>
      ${args.judgingUrl ? `<p>Your judging link stays the same. In round 2 you will score only the finalists.</p>${args.round2OpenDate ? '' : `<a href="${args.judgingUrl}" class="btn">Open round 2 →</a>`}` : ''}
    `),
  }
}

export function round2Open(args: {
  firstName:       string
  competitionName: string
  judgingUrl?:     string
}): { subject: string; html: string } {
  return {
    subject: `Round 2 is open — ${args.competitionName}`,
    html: base(`
      <p>Hi ${args.firstName},</p>
      <p>Round 2 of judging for <strong>${args.competitionName}</strong> is now open. Only the finalists are scored in this round.</p>
      ${args.judgingUrl ? `<a href="${args.judgingUrl}" class="btn">Start round 2 →</a>` : ''}
    `),
  }
}
