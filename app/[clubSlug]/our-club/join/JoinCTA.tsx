'use client'

import { useState } from 'react'
import JoinDialog from '@/components/join/JoinDialog'

type Props = {
  clubName:     string
  clubSlug:     string
  approvalMode: string
  termsUrl:     string | null
  contactEmail?: string | null
}

export default function JoinCTA({ clubName, approvalMode, termsUrl, contactEmail }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 24, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 15, color: 'var(--text-secondary)' }}>Ready to become a member?</p>
        <button
          onClick={() => setOpen(true)}
          style={{
            display: 'inline-block', background: 'var(--action-primary)', color: 'white',
            padding: '10px 24px', borderRadius: 'var(--radius-md)', fontSize: 14, fontWeight: 500,
            border: 'none', cursor: 'pointer', textAlign: 'left',
          }}
        >
          Apply to join
        </button>
      </div>
      <JoinDialog open={open} onClose={() => setOpen(false)} clubName={clubName} approvalMode={approvalMode} termsUrl={termsUrl} contactEmail={contactEmail} />
    </>
  )
}
