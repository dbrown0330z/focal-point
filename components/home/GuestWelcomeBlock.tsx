'use client'

import { useState } from 'react'
import Link from 'next/link'
import LoginModal from './LoginModal'
import JoinDialog from '@/components/join/JoinDialog'
import type { WelcomeContent } from '@/lib/homepage/types'

const HEADINGS = [
  'Every great shot starts somewhere.',
  'Photography is better with people.',
  'Shoot more. Learn more. Share more.',
  'Where photographers come to grow.',
  'Great photography. Great company.',
  'More than a club — a community of photographers.',
]

interface GuestWelcomeBlockProps {
  content:  WelcomeContent
  clubSlug: string
  clubName: string
  approvalMode?: string
  termsUrl?: string | null
  joinOpen?: boolean
  contactEmail?: string | null
}

export default function GuestWelcomeBlock({ content, clubSlug, clubName, approvalMode = 'email_verification', termsUrl = null, joinOpen = true, contactEmail = null }: GuestWelcomeBlockProps) {
  const [loginOpen, setLoginOpen] = useState(false)
  const [joinDialogOpen, setJoinDialogOpen] = useState(false)
  // Fallback headline only when the admin has not set one (otherwise the live block and the editor preview must match)
  const [heading]   = useState(() => HEADINGS[Math.floor(Math.random() * HEADINGS.length)])

  // Replace [Club Name] placeholder in body with the actual club name
  // Site-relative links (e.g. /apply, /our-club/join) belong to this club
  const rawLink = content.ctaLink?.trim() || '/apply'
  const ctaHref = rawLink.startsWith('/') && !rawLink.startsWith(`/${clubSlug}/`) && rawLink !== `/${clubSlug}`
    ? `/${clubSlug}${rawLink}` : rawLink

  // Default button opens the join form right here; a custom link the admin set still navigates
  const opensJoinForm = joinOpen && (!content.ctaLink?.trim() || content.ctaLink.trim() === '/apply')

  const bodyText = (content.body || '').replace(/\[Club Name\]/gi, clubName)

  return (
    <>
      <div
        className="w-full border-b border-border-default"
        style={{ background: 'var(--surface-1)' }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:py-12">

          {/* Text */}
          <div className="max-w-xl">
            <p
              style={{
                fontFamily: 'var(--font-lora, Lora, Georgia, serif)',
                fontSize:   '2rem',
                fontStyle:  'italic',
                fontWeight: 400,
                color:      'var(--text-secondary)',
                lineHeight: 1.35,
              }}
            >
              {content.heading?.trim() ? content.heading : heading}
            </p>
            {bodyText && (
              <p
                className="mt-3 text-base leading-relaxed"
                style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}
              >
                {bodyText}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-shrink-0 items-center gap-3">
            <button
              onClick={() => setLoginOpen(true)}
              className="rounded-lg px-5 py-2 text-sm font-semibold transition-colors"
              style={{
                border:     '1.5px solid var(--action-secondary)',
                color:      'var(--action-secondary)',
                background: 'transparent',
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--action-secondary-hover)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--action-secondary)')}
            >
              Log in
            </button>
            {opensJoinForm ? (
              <button
                onClick={() => setJoinDialogOpen(true)}
                className="rounded-lg px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ background: 'var(--action-primary)', boxShadow: 'var(--action-primary-shadow)', border: 'none' }}
              >
                {content.ctaLabel || 'Join the club'}
              </button>
            ) : (
              <Link
              href={ctaHref}
              className="rounded-lg px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{
                background: 'var(--action-primary)',
                boxShadow:  'var(--action-primary-shadow)',
              }}
            >
              {content.ctaLabel || 'Join the club'}
              </Link>
            )}
          </div>
        </div>
      </div>

      <JoinDialog open={joinDialogOpen} onClose={() => setJoinDialogOpen(false)} clubName={clubName} approvalMode={approvalMode} termsUrl={termsUrl} contactEmail={contactEmail} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} clubSlug={clubSlug} />
    </>
  )
}
