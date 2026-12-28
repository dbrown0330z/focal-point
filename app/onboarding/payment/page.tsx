import Link from 'next/link'
import { Box, Button, Typography } from '@mui/material'
import { completePayment } from '../actions'
import { logout } from '@/app/(auth)/actions'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import PaymentMethodMark from '@/components/payments/PaymentMethodMark'

export const dynamic = 'force-dynamic'

type Dues = {
  club_name: string | null
  dues_annual_standard: number | null
  dues_manual_methods: string[] | null
  dues_cheque_payable_to: string | null
  dues_cheque_mail_to: string | null
  dues_etransfer_email: string | null
  dues_paypal_link: string | null
  dues_venmo_handle: string | null
  dues_cashapp_handle: string | null
  dues_zelle_contact: string | null
}

type Way = { key: string; title: string; text: string; href?: string }

function waysToPay(d: Dues | null): Way[] {
  if (!d) return []
  const m = new Set(d.dues_manual_methods ?? [])
  const out: Way[] = []
  if (m.has('paypal-link') && d.dues_paypal_link) out.push({ key: 'paypal-link', title: 'PayPal', text: 'Pay by PayPal. A card works too, no account needed.', href: d.dues_paypal_link })
  if (m.has('venmo') && d.dues_venmo_handle) out.push({ key: 'venmo', title: 'Venmo', text: 'Send payment to ' + d.dues_venmo_handle + '.' })
  if (m.has('cashapp') && d.dues_cashapp_handle) out.push({ key: 'cashapp', title: 'Cash App', text: 'Send payment to ' + d.dues_cashapp_handle + '.' })
  if (m.has('zelle') && d.dues_zelle_contact) out.push({ key: 'zelle', title: 'Zelle', text: 'Send payment to ' + d.dues_zelle_contact + '.' })
  if (m.has('etransfer') && d.dues_etransfer_email) out.push({ key: 'etransfer', title: 'Interac e-Transfer', text: 'Send an e-Transfer to ' + d.dues_etransfer_email + '.' })
  if (m.has('cheque') && (d.dues_cheque_payable_to || d.dues_cheque_mail_to)) {
    const parts: string[] = []
    if (d.dues_cheque_payable_to) parts.push('Make it payable to ' + d.dues_cheque_payable_to + '.')
    if (d.dues_cheque_mail_to) parts.push('Mail to: ' + d.dues_cheque_mail_to + '.')
    out.push({ key: 'cheque', title: 'Check', text: parts.join(' ') })
  }
  return out
}

const T = {
  primary:   'var(--text-primary)',
  secondary: 'var(--text-secondary)',
}

export default async function OnboardingPaymentPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const service = createServiceClient()
  const { data: mem } = user
    ? await service.from('club_memberships').select('club_id').eq('user_id', user.id).limit(1).maybeSingle()
    : { data: null }
  const { data: dues } = mem?.club_id
    ? await (service.from('club_settings')
        .select('club_name, dues_annual_standard, dues_manual_methods, dues_cheque_payable_to, dues_cheque_mail_to, dues_etransfer_email, dues_paypal_link, dues_venmo_handle, dues_cashapp_handle, dues_zelle_contact')
        .eq('club_id', mem.club_id).maybeSingle() as unknown as Promise<{ data: Dues | null }>)
    : { data: null }
  const amount = dues?.dues_annual_standard ?? 0
  const isFree = amount <= 0
  const price = isFree ? 'Free' : '$' + amount.toFixed(2)
  const ways = isFree ? [] : waysToPay(dues)

  return (
    <Box sx={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>

      {/* Left: Welcome panel */}
      <Box sx={{ width: 460, flexShrink: 0, pt: 1 }}>
        <Typography
          sx={{
            fontFamily: 'var(--font-lora)',
            fontSize: '44px',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.15,
            color: T.primary,
            mb: 3,
          }}
        >
          {'Almost there '}
          <span style={{ color: T.secondary }}>— one last step.</span>
        </Typography>
        <Typography sx={{ fontSize: 20, lineHeight: 1.7, color: T.secondary }}>
          Complete your membership and you&apos;ll be ready to enter your first competition.
        </Typography>
        <Box sx={{ mt: 5 }}>
          <img src="/onboarding-approved.svg" alt="" width={510} height={357} />
        </Box>
      </Box>

      {/* Right: Step indicator + payment */}
      <Box sx={{ flex: 1, minWidth: 0 }}>

        {/* Step indicator */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 6 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{
              width: 24, height: 24, borderRadius: '50%',
              bgcolor: 'var(--status-success-bg)',
              border: '1px solid', borderColor: 'var(--status-success)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#fff" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2 5l2.5 2.5 3.5-4" />
              </svg>
            </Box>
            <Typography sx={{ fontSize: 14, color: T.secondary }}>Complete your profile</Typography>
          </Box>
          <Box sx={{ flex: 1, height: '1px', bgcolor: 'var(--border-default)' }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{
              width: 24, height: 24, borderRadius: '50%',
              bgcolor: 'primary.main',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#fff', lineHeight: 1 }}>2</Typography>
            </Box>
            <Typography sx={{ fontSize: 14, fontWeight: 600, color: T.primary }}>Pay membership fee</Typography>
          </Box>
        </Box>

        {/* Pricing card */}
        <Box sx={{
          borderRadius: 3,
          border: '1px solid', borderColor: 'var(--border-default)',
          bgcolor: 'var(--surface-1)',
          p: 3, mb: 3,
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography sx={{ fontSize: 14, color: T.secondary }}>Annual membership</Typography>
            <Typography sx={{ fontSize: 14, fontWeight: 600, color: T.primary }}>{price}</Typography>
          </Box>
          <Box sx={{ borderTop: '1px solid', borderColor: 'var(--border-subtle)', pt: 2, display: 'flex', justifyContent: 'space-between' }}>
            <Typography sx={{ fontSize: 15, fontWeight: 500, color: T.primary }}>Total</Typography>
            <Typography sx={{ fontSize: 15, fontWeight: 700, color: T.primary }}>{price}</Typography>
          </Box>
        </Box>

        {/* How to pay */}
        {ways.length > 0 ? (
          <Box sx={{ mb: 3 }}>
            <Typography sx={{ fontSize: 16, fontWeight: 600, color: T.primary, mb: 1.5 }}>How to pay</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {ways.map(w => (
                <Box key={w.key} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', p: 2, borderRadius: 2, border: '1px solid', borderColor: 'var(--border-default)', bgcolor: 'var(--surface-2)' }}>
                  <PaymentMethodMark method={w.key} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: 600, color: T.primary }}>{w.title}</Typography>
                    <Typography sx={{ fontSize: 14, color: T.secondary, lineHeight: 1.6 }}>{w.text}</Typography>
                    {w.href && (
                      <Button variant="outlined" color="secondary" size="small" component="a" href={w.href} target="_blank" rel="noopener noreferrer" sx={{ mt: 1 }}>
                        Pay with {w.title}
                      </Button>
                    )}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        ) : !isFree ? (
          <Typography sx={{ fontSize: 14, color: T.secondary, mb: 3 }}>
            The club has not listed how to pay yet. Contact {dues?.club_name ?? 'the club'} to arrange your dues.
          </Typography>
        ) : null}

        {/* Placeholder notice: payment tracking is not connected yet */}
        <Box sx={{
          borderRadius: 2, border: '1px solid', borderColor: 'var(--status-warning)',
          bgcolor: 'var(--status-warning-bg)', px: 2, py: 1.5, mb: 4,
        }}>
          <Typography sx={{ fontSize: 14, color: 'var(--status-warning-text)' }}>
            <strong>Preview:</strong> Payments are not tracked yet. {isFree ? 'Continue to activate your membership.' : 'Pay the club using a method above, then continue to activate your membership.'}
          </Typography>
        </Box>

        {/* Actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <form action={logout}>
            <Button type="submit" variant="outlined" color="secondary" size="small">Cancel</Button>
          </form>
          <Box sx={{ flex: 1 }} />
          <Button variant="outlined" color="secondary" size="small" component={Link} href="/onboarding/profile">
            ← Back
          </Button>
          <form action={completePayment}>
            <Button type="submit" variant="contained" size="small">{isFree ? 'Activate membership' : "I've paid, activate membership"}</Button>
          </form>
        </Box>

      </Box>
    </Box>
  )
}
