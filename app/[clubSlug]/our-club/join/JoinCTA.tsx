'use client'

import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  FormLabel,
  IconButton,
  OutlinedInput,
  Stack,
  Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined'
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined'
import { applyForMembership, createMembership } from '@/app/apply/actions'
import { createBrowserClient } from '@supabase/ssr'

type Props = {
  clubName:     string
  clubSlug:     string
  approvalMode: string
  termsUrl:     string | null
}

export default function JoinCTA({ clubName, clubSlug, approvalMode, termsUrl }: Props) {
  const [open,                 setOpen]                 = useState(false)
  const [submitted,            setSubmitted]            = useState(false)
  const [requiresVerification, setRequiresVerification] = useState(false)
  const [submitting,           setSubmitting]           = useState(false)
  const [serverError,          setServerError]          = useState<string | null>(null)
  const [agreedTerms,          setAgreedTerms]          = useState(false)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' })

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const passwordMismatch = form.confirmPassword.length > 0 && form.password !== form.confirmPassword
  const canSubmit = Boolean(
    form.firstName.trim() && form.lastName.trim() && form.email.trim() &&
    form.password.length >= 8 && form.confirmPassword === form.password &&
    (!termsUrl || agreedTerms)
  )

  function handleOpen() {
    setOpen(true)
    setSubmitted(false)
    setServerError(null)
    setAgreedTerms(false)
    setForm({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setServerError(null)

    if (approvalMode !== 'admin_approval') {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { flowType: 'implicit' } }
      )
      const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim()
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: form.email, password: form.password,
        options: { data: { display_name: displayName, first_name: form.firstName.trim(), last_name: form.lastName.trim(), club_name: clubName } },
      })
      if (signUpError) { setServerError(signUpError.message); setSubmitting(false); return }
      const userId = signUpData.user?.id
      if (userId) {
        const memberResult = await createMembership({ userId, firstName: form.firstName, lastName: form.lastName })
        if (memberResult?.error) { setServerError(memberResult.error); setSubmitting(false); return }
      }
      setRequiresVerification(true)
      setSubmitted(true)
    } else {
      const result = await applyForMembership({ firstName: form.firstName, lastName: form.lastName, email: form.email, password: form.password })
      if (result?.error) { setServerError(result.error); setSubmitting(false) }
      else { setRequiresVerification(false); setSubmitted(true) }
    }
    setSubmitting(false)
  }

  return (
    <>
      <div style={{
        borderTop: '1px solid var(--border-subtle)',
        paddingTop: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>
        <p style={{ margin: 0, fontSize: 15, color: 'var(--text-secondary)' }}>
          Ready to become a member?
        </p>
        <button
          onClick={handleOpen}
          style={{
            display: 'inline-block',
            background: 'var(--action-primary)',
            color: 'white',
            padding: '10px 24px',
            borderRadius: 'var(--radius-md)',
            fontSize: 14,
            fontWeight: 500,
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          Apply to join
        </button>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 'var(--radius-lg)', m: 2 } } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 600, color: 'text.primary' }}>
            {submitted ? (requiresVerification ? 'Check your email' : 'Application submitted') : `Join ${clubName}`}
          </Typography>
          <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          {submitted ? (
            /* Confirmation state */
            <Box sx={{ py: 3, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              {requiresVerification ? (
                <MarkEmailReadOutlinedIcon sx={{ fontSize: 48, color: 'var(--action-primary)' }} />
              ) : (
                <CheckCircleOutlineIcon sx={{ fontSize: 48, color: 'var(--status-success)' }} />
              )}
              {requiresVerification ? (
                <>
                  <Typography sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
                    We sent a confirmation link to{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{form.email}</strong>.
                    Click the link to verify your account and activate your membership.
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.disabled', lineHeight: 1.6 }}>
                    Didn&rsquo;t get it? Check your spam folder or contact the club.
                  </Typography>
                </>
              ) : (
                <Typography sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
                  Thanks for applying! A club admin will review your application and email you at{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{form.email}</strong> once approved.
                </Typography>
              )}
              <Button variant="outlined" color="secondary" onClick={() => setOpen(false)} sx={{ mt: 1 }}>
                Close
              </Button>
            </Box>
          ) : (
            /* Application form */
            <Box component="form" onSubmit={handleSubmit} noValidate sx={{ pt: 1 }}>
              {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
              <Stack spacing={2.5}>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                  <Box>
                    <FormLabel htmlFor="jc-firstName" sx={{ display: 'block', mb: 0.75, fontSize: 13, fontWeight: 500 }}>First name</FormLabel>
                    <OutlinedInput id="jc-firstName" fullWidth required size="small" placeholder="Jane" value={form.firstName} onChange={e => set('firstName', e.target.value)} />
                  </Box>
                  <Box>
                    <FormLabel htmlFor="jc-lastName" sx={{ display: 'block', mb: 0.75, fontSize: 13, fontWeight: 500 }}>Last name</FormLabel>
                    <OutlinedInput id="jc-lastName" fullWidth required size="small" placeholder="Smith" value={form.lastName} onChange={e => set('lastName', e.target.value)} />
                  </Box>
                </Box>

                <Box>
                  <FormLabel htmlFor="jc-email" sx={{ display: 'block', mb: 0.75, fontSize: 13, fontWeight: 500 }}>Email address</FormLabel>
                  <OutlinedInput id="jc-email" type="email" fullWidth required size="small" placeholder="jane@example.com" autoComplete="email" value={form.email} onChange={e => set('email', e.target.value)} />
                </Box>

                <Box>
                  <FormLabel htmlFor="jc-password" sx={{ display: 'block', mb: 0.75, fontSize: 13, fontWeight: 500 }}>Password</FormLabel>
                  <OutlinedInput id="jc-password" type="password" fullWidth required size="small" placeholder="Min. 8 characters" autoComplete="new-password" value={form.password} onChange={e => set('password', e.target.value)} />
                </Box>

                <Box>
                  <FormLabel htmlFor="jc-confirmPassword" sx={{ display: 'block', mb: 0.75, fontSize: 13, fontWeight: 500 }}>Confirm password</FormLabel>
                  <OutlinedInput id="jc-confirmPassword" type="password" fullWidth required size="small" placeholder="Re-enter your password" autoComplete="new-password" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} error={passwordMismatch} />
                  {passwordMismatch && <Typography sx={{ mt: 0.5, fontSize: 12, color: 'error.main' }}>Passwords don&apos;t match</Typography>}
                </Box>

                {termsUrl && (
                  <Box component="label" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, cursor: 'pointer', userSelect: 'none' }}>
                    <Box component="input" type="checkbox" checked={agreedTerms} onChange={e => setAgreedTerms(e.target.checked)} sx={{ mt: '2px', flexShrink: 0, width: 16, height: 16, cursor: 'pointer' }} />
                    <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.55 }}>
                      I have read and agree to the{' '}
                      <Box component="a" href={termsUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} sx={{ color: 'var(--action-primary)', textDecoration: 'underline' }}>
                        {clubName} membership terms
                      </Box>.
                    </Typography>
                  </Box>
                )}

                <Button type="submit" variant="contained" fullWidth disabled={!canSubmit || submitting} sx={{ py: 1.25 }}>
                  {submitting ? 'Creating account…' : 'Create account'}
                </Button>
              </Stack>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
