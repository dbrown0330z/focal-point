'use client'

import { useState } from 'react'
import AwardsOnlyBoard, { type BoardSubmission } from '../[token]/judge/[categoryId]/awards/AwardsOnlyBoard'
import { DEFAULT_AWARD_TIERS } from '@/lib/judging/awards'
import type { AwardTier } from '@/types/competition'

// Admin preview of the awards-only screen. State lives in the browser only; nothing is saved.
export default function PreviewAwardsOnly({ submissions, awardTypes = DEFAULT_AWARD_TIERS }: { submissions: BoardSubmission[]; awardTypes?: AwardTier[] }) {
  const [awards, setAwards] = useState<Record<string, string | null>>({})

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '28px 24px 80px' }}>
      <h1 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 6px' }}>Sample category — Awards</h1>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.6 }}>
        Tap an image to choose an award for it. Each award can only be given as many times as shown below.
      </p>
      <AwardsOnlyBoard
        submissions={submissions}
        awardTypes={awardTypes}
        awards={awards}
        onAssign={(id, awardId) => {
          setAwards(prev => ({ ...prev, [id]: awardId }))
        }}
      />
    </div>
  )
}
