'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { submitClubApplication } from './actions'
import { CHARITIES, DONATION_PERCENT } from '@/lib/marketing/config'

const SS_KEY = 'fp_start_success'

function slugPreview(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40) || null
}

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  background: '#F9F6F0',
  border: '1px solid rgba(22,20,18,0.18)',
  borderRadius: 8,
  padding: '10px 14px',
  fontSize: 16,
  color: '#161412',
  height: 44,
  outline: 'none',
  transition: 'border-color 0.15s',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 15,
  fontWeight: 600,
  marginBottom: 7,
  color: '#2C2620',
}

const helperStyle: React.CSSProperties = {
  marginTop: 7,
  fontSize: 13,
  color: '#5C5047',
  lineHeight: 1.5,
}

type Phase = 'form' | 'success' | 'exists'
type SuccessData = { firstName: string; email: string; emailError?: string }

export default function StartClient() {
  const [clubName,      setClubName]      = useState('')
  const [firstName,     setFirstName]     = useState('')
  const [lastName,      setLastName]      = useState('')
  const [email,         setEmail]         = useState('')
  const [charity,       setCharity]       = useState<string>(CHARITIES[0].id)
  const [submitting,    setSubmitting]    = useState(false)
  const [error,         setError]         = useState<string | null>(null)
  const [phase,         setPhase]         = useState<Phase>('form')
  const [successData,   setSuccessData]   = useState<SuccessData>({ firstName: '', email: '' })
  const [honeypot,      setHoneypot]      = useState('')

  // Recover success state if Next.js remounted the component after server action
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SS_KEY)
      if (stored) {
        const data: SuccessData & { phase: Phase } = JSON.parse(stored)
        if (data.phase === 'success' || data.phase === 'exists') {
          setSuccessData({ firstName: data.firstName, email: data.email, emailError: data.emailError })
          setPhase(data.phase)
        }
      }
    } catch { /* ignore */ }
  }, [])

  const preview = slugPreview(clubName)

  function persist(p: Phase, d: SuccessData) {
    try { sessionStorage.setItem(SS_KEY, JSON.stringify({ phase: p, ...d })) } catch { /* ignore */ }
  }

  function reset() {
    try { sessionStorage.removeItem(SS_KEY) } catch { /* ignore */ }
    setPhase('form')
    setSuccessData({ firstName: '', email: '' })
    setClubName(''); setFirstName(''); setLastName(''); setEmail('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const fd = new FormData()
    fd.set('website',      honeypot)
    fd.set('clubName',     clubName)
    fd.set('firstName',    firstName)
    fd.set('lastName',     lastName)
    fd.set('contactEmail', email)
    fd.set('charity',      charity)
    const res = await submitClubApplication(fd)
    setSubmitting(false)
    if (res.error) { setError(res.error); return }
    if (res.alreadyActive) {
      const d = { firstName, email }
      persist('exists', d)
      setSuccessData(d)
      setPhase('exists')
      return
    }
    const d: SuccessData = { firstName, email, emailError: res.emailError }
    persist('success', d)
    setSuccessData(d)
    setPhase('success')
  }

  if (phase === 'success') {
    const { firstName: fn, email: em, emailError } = successData
    return (
      <div style={{ textAlign: 'center', padding: '32px 0' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 60, height: 60, borderRadius: '50%',
          background: 'rgba(26,105,72,0.10)',
          marginBottom: 20,
        }}>
          <svg width="26" height="26" fill="none" stroke="#1A6948" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 style={{ fontSize: 22, fontWeight: 700, color: '#161412', marginBottom: 12 }}>
          You&apos;re on your way{fn ? `, ${fn}` : ''}!
        </h3>

        {emailError ? (
          <div style={{
            background: '#FFFBE6', border: '1px solid rgba(166,124,0,0.25)',
            borderRadius: 8, padding: '14px 18px', marginBottom: 24, textAlign: 'left',
          }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: '#6B5000', margin: '0 0 6px' }}>
              Your club was created, but we had trouble sending the confirmation email.
            </p>
            <p style={{ fontSize: 14, color: '#6B5000', margin: 0, lineHeight: 1.6 }}>
              Please email us at{' '}
              <a href="mailto:support@focalpointhq.com" style={{ color: '#6B5000', fontWeight: 600 }}>
                support@focalpointhq.com
              </a>{' '}
              and we&apos;ll get you set up manually. Quote the address{em ? <> <strong>{em}</strong></> : ''}.
            </p>
            <p style={{ fontSize: 12, color: '#9A7800', margin: '8px 0 0', fontFamily: 'var(--font-roboto-mono, monospace)' }}>
              Error: {emailError}
            </p>
          </div>
        ) : (
          <p style={{ fontSize: 16, lineHeight: 1.7, color: '#4A4037', maxWidth: '34ch', margin: '0 auto 24px' }}>
            Check <strong style={{ color: '#161412' }}>{em}</strong> for your confirmation link — it should arrive in the next minute or two.
          </p>
        )}

        <Link href="/about" onClick={reset} style={{ fontSize: 15, color: '#1A6948', textDecoration: 'none', fontWeight: 600 }}>
          ← Back to Focal Point
        </Link>
      </div>
    )
  }

  if (phase === 'exists') {
    const { email: em } = successData
    return (
      <div style={{ textAlign: 'center', padding: '32px 0' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 60, height: 60, borderRadius: '50%',
          background: 'rgba(26,105,72,0.10)',
          marginBottom: 20,
        }}>
          <svg width="26" height="26" fill="none" stroke="#1A6948" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 style={{ fontSize: 22, fontWeight: 700, color: '#161412', marginBottom: 12 }}>
          Good news — you&apos;re already set up!
        </h3>
        <p style={{ fontSize: 16, lineHeight: 1.7, color: '#4A4037', maxWidth: '34ch', margin: '0 auto 28px' }}>
          A Focal Point site is already registered to <strong style={{ color: '#161412' }}>{em}</strong>. Log in to access it, or check your inbox for a setup link if you haven&apos;t finished yet.
        </p>
        <Link href="/login" onClick={reset} style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: '#E8B14A', color: '#161412',
          padding: '11px 24px', borderRadius: 8,
          fontSize: 15, fontWeight: 700, textDecoration: 'none',
        }}>
          Log in →
        </Link>
        <p style={{ marginTop: 20, fontSize: 14, color: '#5C5047' }}>
          <button
            type="button"
            onClick={reset}
            style={{ background: 'none', border: 'none', padding: 0, color: '#5C5047', fontSize: 14, cursor: 'pointer', textDecoration: 'underline' }}
          >
            Start over with a different email
          </button>
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 22 }}>
      {/* Honeypot — bots fill this, humans don't see it */}
      <input
        type="text"
        name="website"
        value={honeypot}
        onChange={e => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
      />

      <div>
        <label style={labelStyle}>
          Club name <span aria-hidden="true" style={{ color: '#C0392B' }}>*</span>
          <span className="sr-only"> (required)</span>
        </label>
        <input
          type="text"
          required
          placeholder="e.g. Six Rivers Photography Club"
          value={clubName}
          onChange={e => setClubName(e.target.value)}
          style={inputStyle}
          aria-required="true"
        />
        {preview && (
          <p style={{ ...helperStyle, fontFamily: 'var(--font-roboto-mono, monospace)' }}>
            focalpointhq.com/<span style={{ color: '#2C2620', fontWeight: 600 }}>{preview}</span>
          </p>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div>
          <label style={labelStyle}>
            First name <span aria-hidden="true" style={{ color: '#C0392B' }}>*</span>
            <span className="sr-only"> (required)</span>
          </label>
          <input
            type="text"
            required
            placeholder="Jane"
            value={firstName}
            onChange={e => setFirstName(e.target.value)}
            style={inputStyle}
            aria-required="true"
          />
        </div>
        <div>
          <label style={labelStyle}>
            Last name <span aria-hidden="true" style={{ color: '#C0392B' }}>*</span>
            <span className="sr-only"> (required)</span>
          </label>
          <input
            type="text"
            required
            placeholder="Smith"
            value={lastName}
            onChange={e => setLastName(e.target.value)}
            style={inputStyle}
            aria-required="true"
          />
        </div>
      </div>

      <div>
        <label style={labelStyle}>
          Email address <span aria-hidden="true" style={{ color: '#C0392B' }}>*</span>
          <span className="sr-only"> (required)</span>
        </label>
        <input
          type="email"
          required
          placeholder="you@club.org"
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={inputStyle}
          aria-required="true"
          aria-describedby="email-hint"
        />
        <p id="email-hint" style={helperStyle}>
          Your confirmation link goes here. This will be your primary contact email — you can change it anytime.
        </p>
      </div>

      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend style={labelStyle}>Which charity should your club support?</legend>
        {CHARITIES.map(c => (
          <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, padding: '6px 0', cursor: 'pointer' }}>
            <input type="radio" name="charity" value={c.id} checked={charity === c.id} onChange={() => setCharity(c.id)} />
            {c.name}
          </label>
        ))}
        <p style={helperStyle}>{DONATION_PERCENT}% of your fees goes to the charity you pick. You can change it anytime.</p>
      </fieldset>

      {error && (
        <p role="alert" style={{
          borderRadius: 8, padding: '12px 16px', fontSize: 15,
          background: '#FDEEEE', color: '#7A1515',
          border: '1px solid rgba(211,47,47,0.18)',
          margin: 0,
        }}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        style={{
          width: '100%',
          background: submitting ? 'rgba(232,177,74,0.60)' : '#E8B14A',
          color: '#161412',
          border: 'none',
          borderRadius: 8,
          padding: '13px 20px',
          fontSize: 17,
          fontWeight: 700,
          cursor: submitting ? 'not-allowed' : 'pointer',
          letterSpacing: '-0.01em',
          transition: 'background 0.15s',
          marginTop: 4,
        }}
      >
        {submitting ? 'Starting your trial…' : 'Start free trial'}
      </button>

      <p style={{ textAlign: 'center', fontSize: 14, color: '#5C5047', lineHeight: 1.6, margin: 0 }}>
        60 days free · No credit card · No commitment
      </p>
    </form>
  )
}
