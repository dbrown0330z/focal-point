import { createServiceClient } from '@/lib/supabase/service'
import { requirePageEnabled } from '@/lib/page-toggles'
import { getClubContext } from '@/lib/club-context'
import JoinCTA from './JoinCTA'
import PaymentMethodMark from '@/components/payments/PaymentMethodMark'
import CheckIllustration from '@/components/illustrations/CheckIllustration'

export const dynamic = 'force-dynamic'

type DuesSettings = {
  club_name:                       string
  approval_mode:                   string | null
  membership_terms_source:         string | null
  membership_terms_content:        string | null
  membership_terms_file_path:      string | null
  dues_manual_methods:             string[] | null
  dues_cheque_payable_to:          string | null
  dues_cheque_mail_to:             string | null
  dues_etransfer_email:            string | null
  dues_paypal_link:                string | null
  dues_venmo_handle:               string | null
  dues_cashapp_handle:             string | null
  dues_zelle_contact:              string | null
  dues_annual_standard:            number | null
  join_open:                       boolean
  contact_email:                   string | null
}

function PaymentMethodCard({
  method,
  title,
  description,
  instructions,
  linkHref,
  linkLabel,
}: {
  method:       string
  title:        string
  description:  string
  instructions: string
  linkHref?:    string
  linkLabel?:   string
}) {
  return (
    <div style={{
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-md)',
      padding: '16px 20px',
      background: 'var(--surface-2)',
      display: 'flex', alignItems: 'flex-start', gap: 16,
    }}>
      <div style={{ flexShrink: 0, width: 44, display: 'flex', justifyContent: 'center', paddingTop: 2 }}>
        {method === 'cheque' ? <CheckIllustration width={44} /> : <PaymentMethodMark method={method} size={40} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
      <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
        {title}
      </p>
      <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {description}
      </p>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.6 }}>
        {instructions}
        {linkHref && linkLabel && (
          <>
            {' '}
            <a
              href={linkHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--action-primary)', textDecoration: 'underline' }}
            >
              {linkLabel}
            </a>
          </>
        )}
      </p>
      </div>
    </div>
  )
}

export default async function JoinPage() {
  await requirePageEnabled('join')
  const admin    = createServiceClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminAny = admin as any
  const ctx   = await getClubContext()
  const clubId   = ctx?.clubId
  const clubSlug = ctx?.clubSlug ?? ''

  const { createClient } = await import('@/lib/supabase/server')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const isLoggedIn = Boolean(user)

  const [{ data: pageRaw }, { data: settingsRaw }] = await Promise.all([
    clubId
      ? (adminAny.from('pages').select('content').eq('slug', 'join-renew').eq('club_id', clubId).maybeSingle() as Promise<{ data: { content: string | null } | null }>)
      : Promise.resolve({ data: null }),
    clubId
      ? (admin.from('club_settings').select('club_name, approval_mode, membership_terms_source, membership_terms_content, membership_terms_file_path, dues_manual_methods, dues_cheque_payable_to, dues_cheque_mail_to, dues_etransfer_email, dues_paypal_link, dues_venmo_handle, dues_cashapp_handle, dues_zelle_contact, dues_annual_standard, join_open, contact_email').eq('club_id', clubId).single() as unknown as Promise<{ data: DuesSettings | null }>)
      : Promise.resolve({ data: null }),
  ])

  const settings     = settingsRaw
  const approvalMode = settings?.approval_mode ?? 'email_verification'
  const hasTerms     = Boolean(
    settings?.membership_terms_content ||
    (settings?.membership_terms_source === 'custom' && settings?.membership_terms_file_path)
  )
  const termsUrl = hasTerms ? `/${clubSlug}/terms` : null
  const defaultHtml  = approvalMode === 'admin_approval'
    ? [
        '<h2>Joining the club</h2>',
        '<p>Interested in becoming a member? Click <strong>Apply to join</strong> below to get started — it only takes a few minutes.</p>',
        '<p>Once you submit your application, one of our admins will review it and reach out to you as soon as possible. You\'ll receive an email once your membership has been approved.</p>',
        '<h2>Renewing your membership</h2>',
        '<p>Current members can renew at any time using the <strong>Renew membership</strong> button on the About page. We recommend renewing before the new club season begins so you\'re all set for competitions, events, and everything else the year has in store.</p>',
      ].join('')
    : [
        '<h2>Joining the club</h2>',
        '<p>Interested in becoming a member? Click <strong>Apply to join</strong> below to get started — it only takes a few minutes.</p>',
        '<p>After submitting your application, we\'ll send a confirmation email to the address you provided. Click the link to verify your account and your membership will be activated automatically.</p>',
        '<h2>Renewing your membership</h2>',
        '<p>Current members can renew at any time using the <strong>Renew membership</strong> button on the About page. We recommend renewing before the new club season begins so you\'re all set for competitions, events, and everything else the year has in store.</p>',
      ].join('')
  const html = pageRaw?.content ?? defaultHtml
  const methods      = Array.from(new Set((settings?.dues_manual_methods ?? []) as string[]))
  const annualDues   = settings?.dues_annual_standard
  const joinOpen     = settings?.join_open ?? true

  const paymentCards: React.ReactNode[] = []

  if (methods.includes('paypal-link') && settings?.dues_paypal_link) {
    paymentCards.push(
      <PaymentMethodCard
        key="paypal"
        method="paypal-link"
        title="PayPal"
        description="Send payment via PayPal — no account required to pay with a credit or debit card."
        instructions={`Click the link to send your dues payment via PayPal.`}
        linkHref={settings.dues_paypal_link}
        linkLabel="Pay with PayPal"
      />
    )
  }

  if (methods.includes('venmo') && settings?.dues_venmo_handle) {
    paymentCards.push(
      <PaymentMethodCard
        key="venmo"
        method="venmo"
        title="Venmo"
        description="Send payment using the Venmo app. A Venmo account is required."
        instructions={`Open the Venmo app and send payment to ${settings.dues_venmo_handle}.`}
      />
    )
  }

  if (methods.includes('cashapp') && settings?.dues_cashapp_handle) {
    paymentCards.push(
      <PaymentMethodCard
        key="cashapp"
        method="cashapp"
        title="Cash App"
        description="Send payment using the Cash App. A Cash App account is required."
        instructions={`Open the Cash App and send payment to ${settings.dues_cashapp_handle}.`}
      />
    )
  }

  if (methods.includes('zelle') && settings?.dues_zelle_contact) {
    paymentCards.push(
      <PaymentMethodCard
        key="zelle"
        method="zelle"
        title="Zelle"
        description="Send payment via Zelle through your bank app. A bank account with Zelle is required."
        instructions={`Send your payment via Zelle to ${settings.dues_zelle_contact}.`}
      />
    )
  }

  if (methods.includes('cheque') && (settings?.dues_cheque_payable_to || settings?.dues_cheque_mail_to)) {
    const payableTo  = settings?.dues_cheque_payable_to
    const mailTo     = settings?.dues_cheque_mail_to
    let instructions = 'Make your check payable to'
    if (payableTo) instructions += ` ${payableTo}`
    if (payableTo && mailTo) instructions += '.'
    if (mailTo) instructions += ` Mail to: ${mailTo}.`
    paymentCards.push(
      <PaymentMethodCard
        key="cheque"
        method="cheque"
        title="Check"
        description="Mail a personal check to the club."
        instructions={instructions}
      />
    )
  }

  if (methods.includes('etransfer') && settings?.dues_etransfer_email) {
    paymentCards.push(
      <PaymentMethodCard
        key="etransfer"
        method="etransfer"
        title="Interac e-Transfer"
        description="Send an e-Transfer through your Canadian bank's online banking. No registration required by the recipient."
        instructions={`Send your e-Transfer to ${settings.dues_etransfer_email}.`}
      />
    )
  }

  const isFree = !annualDues || annualDues <= 0

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', gap: 48, alignItems: 'flex-start' }}>

      {/* Left — main content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h1 style={{
          fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em',
          color: 'var(--text-primary)', margin: '0 0 24px',
        }}>
          Join / Renew
        </h1>

        {/* Custom intro block */}
        {html && (
          <div
            className="about-page-content"
            dangerouslySetInnerHTML={{ __html: html }}
            style={{ marginBottom: 32 }}
          />
        )}

        {/* Payment methods */}
        {!isFree && paymentCards.length > 0 && (
          <div style={{ marginBottom: 32 }}>
            <h2 style={{
              fontSize: 18, fontWeight: 600, color: 'var(--text-primary)',
              margin: '0 0 12px', letterSpacing: '-0.01em',
            }}>
              How to pay
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {paymentCards}
            </div>
          </div>
        )}

        {/* CTA — only for anonymous visitors when applications are open */}
        {!isLoggedIn && joinOpen && (
          <JoinCTA
            clubName={settings?.club_name ?? 'Our Camera Club'}
            clubSlug={clubSlug}
            approvalMode={approvalMode}
            termsUrl={termsUrl}
            contactEmail={settings?.contact_email ?? null}
          />
        )}
      </div>

      {/* Right — dues panel */}
      <div style={{
        width: 240,
        flexShrink: 0,
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        background: 'var(--surface-2)',
      }}>
        <div style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--surface-1)',
        }}>
          <p style={{ margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            Membership
          </p>
        </div>
        <div style={{ padding: '16px' }}>
          <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            Annual dues
          </p>
          {isFree ? (
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
              Free — no charge to join
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              ${annualDues!.toFixed(2)}
              <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-secondary)', marginLeft: 4 }}>/year</span>
            </p>
          )}

          {!isFree && paymentCards.length > 0 && (
            <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {methods.length === 1 ? '1 payment method accepted.' : `${methods.length} payment methods accepted.`} See below for details.
            </p>
          )}
        </div>
      </div>

    </div>
  )
}
