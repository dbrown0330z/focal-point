'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import SubmitModal from '@/app/[clubSlug]/(member)/competitions/SubmitModal'

type Category = { id: string; name: string; count?: number }

type Props = {
  comp: {
    id:         string
    name:       string
    memberMax:  number
    memberUsed: number
    categories: Category[]
  }
  userId: string
  complete: boolean
}

export default function OpenCompActivityButton({ comp, userId, complete }: Props) {
  const [open, setOpen] = useState(false)
  const { clubSlug } = useParams<{ clubSlug: string }>()

  // All entries used: nothing to submit, so go manage the existing ones
  if (complete) {
    return (
      <a href={`/${clubSlug}/competitions`} style={{ fontSize: 14, fontWeight: 600, color: 'var(--action-primary)', flexShrink: 0, whiteSpace: 'nowrap', textDecoration: 'none' }}>
        Edit your submissions →
      </a>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{
          fontSize:       12,
          fontWeight:     600,
          color:          'var(--action-primary)',
          background:     'none',
          border:         'none',
          padding:        0,
          cursor:         'pointer',
          flexShrink:     0,
          whiteSpace:     'nowrap',
          textDecoration: 'none',
        }}
      >
        Submit an image →
      </button>

      {open && (
        <SubmitModal
          open
          onClose={() => setOpen(false)}
          onSuccess={() => setOpen(false)}
          userId={userId}
          competitionId={comp.id}
          competitionTitle={comp.name}
          categories={comp.categories}
        />
      )}
    </>
  )
}
