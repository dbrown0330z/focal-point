'use client'

import { useState } from 'react'
import Link from 'next/link'

const labelSx: React.CSSProperties = {
  display: 'block',
  marginBottom: '6px',
  fontSize: '13px',
  fontWeight: 500,
  color: '#E8E8E8',
  fontFamily: 'var(--font-nunito, Nunito, system-ui, sans-serif)',
}

const inputCls = [
  'w-full rounded-lg px-3 py-2 text-sm outline-none transition-colors',
  'font-[family-name:var(--font-nunito)]',
].join(' ')

const inputStyle: React.CSSProperties = {
  background: '#292929',
  border: '1px solid rgba(255,255,255,0.12)',
  color: '#E8E8E8',
  fontFamily: 'var(--font-nunito, Nunito, system-ui, sans-serif)',
}

export default function LoginForm({
  errorParam,
  pendingParam,
  resetParam,
  verifiedParam,
  nextParam,
  clubSlug,
  clubName,
  isFpAdmin,
}: {
  errorParam?: string
  pendingParam?: string
  resetParam?: string
  verifiedParam?: string
  nextParam?: string
  clubSlug?: string
  clubName?: string
  isFpAdmin?: boolean
}) {
  const [loading, setLoading] = useState(false)

  return (
    <>
      {isFpAdmin && (
        <p style={{ marginBottom: '16px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#9E9E9E', fontFamily: 'var(--font-nunito, Nunito, system-ui, sans-serif)' }}>
          Focal Point Admin
        </p>
      )}
      {clubName && (
        <p style={{ marginBottom: '16px', fontSize: '13px', fontWeight: 600, color: 'var(--action-primary)', fontFamily: 'var(--font-lora, Lora, Georgia, serif)' }}>
          {clubName}
        </p>
      )}
      <h2 style={{
        marginBottom: '24px', fontSize: '20px', fontWeight: 600,
        color: '#E8E8E8', fontFamily: 'var(--font-lora, Lora, Georgia, serif)',
      }}>
        {/* Generic login (no club in the URL): we find their club after they log in */}
        {clubSlug ? 'Log in' : 'Log in to your club\u2019s site'}
      </h2>

      {verifiedParam && (
        <div className="mb-4 rounded-lg px-4 py-3 text-sm" style={{ background: 'rgba(26,105,72,0.12)', border: '1px solid rgba(26,105,72,0.35)', color: '#97C459' }}>
          <strong style={{ display: 'block', marginBottom: 4 }}>Email verified — your club is ready!</strong>
          Use <strong>Forgot your password?</strong> below to set your password and get started.
        </div>
      )}

      {resetParam && (
        <div className="mb-4 rounded-lg border border-status-success bg-status-success-bg px-4 py-3 text-sm text-status-success-text">
          Password updated — you can now log in.
        </div>
      )}

      {pendingParam && (
        <div className="mb-4 rounded-lg px-4 py-3 text-sm" style={{ background: 'rgba(166,124,0,0.12)', border: '1px solid rgba(166,124,0,0.35)', color: '#FAD84A' }}>
          Your account is pending approval. You&apos;ll be able to log in once an admin activates it.
        </div>
      )}

      {errorParam && (
        <div className="mb-4 rounded-lg px-4 py-3 text-sm" style={{ background: 'rgba(211,47,47,0.12)', border: '1px solid rgba(211,47,47,0.35)', color: '#F09595' }}>
          {errorParam}
        </div>
      )}

      {/*
        Native HTML form POST to the API route.
        The server sets session cookies directly on the 303 redirect response,
        so the browser stores them before making the GET /default request.
        No JS cookie-setting involved — eliminates all browser cookie-race issues.
      */}
      <form
        action="/api/auth/login"
        method="POST"
        className="flex flex-col gap-4"
        onSubmit={() => setLoading(true)}
      >
        {nextParam
          ? <input type="hidden" name="next" value={nextParam} />
          : clubSlug && <input type="hidden" name="next" value={`/${clubSlug}`} />
        }
        <div>
          <label htmlFor="email" style={labelSx}>Email</label>
          <input
            id="email" name="email" type="email" autoComplete="email" required
            placeholder="you@example.com"
            className={inputCls}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="password" style={labelSx}>Password</label>
          <input
            id="password" name="password" type="password" autoComplete="current-password" required
            className={inputCls}
            style={inputStyle}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:opacity-60"
          style={{
            background: 'var(--action-primary)',
            fontFamily: 'var(--font-nunito, Nunito, system-ui, sans-serif)',
          }}
        >
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-3 text-center text-sm" style={{ color: '#9E9E9E', fontFamily: 'var(--font-nunito, Nunito, system-ui, sans-serif)' }}>
        <Link href={clubSlug ? `/${clubSlug}/forgot-password` : '/forgot-password'} className="hover:underline" style={{ color: 'var(--action-primary)' }}>
          Forgot your password?
        </Link>
      </p>

      {/* Joining only makes sense on a specific club's login page */}
      {clubSlug && (
        <p className="mt-6 text-center text-sm" style={{ color: '#9E9E9E', fontFamily: 'var(--font-nunito, Nunito, system-ui, sans-serif)' }}>
          Not a member?{' '}
          <Link href={`/${clubSlug}/apply`} className="font-medium hover:underline" style={{ color: 'var(--action-primary)' }}>
            Request to join
          </Link>
        </p>
      )}
    </>
  )
}
