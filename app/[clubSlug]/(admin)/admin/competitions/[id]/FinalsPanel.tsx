'use client'

import { useState, useTransition } from 'react'
import { Alert, Box, Button, Typography } from '@mui/material'
import { advanceToFinals } from '../actions'

export function FinalsPanel({ competitionId, currentRound, finalistsPerCategory, canAdvance }: {
  competitionId: string
  currentRound: 1 | 2
  finalistsPerCategory: number
  canAdvance: boolean
}) {
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  return (
    <Box sx={{ border: '1px solid var(--border-default)', borderRadius: 2, p: 2.5, bgcolor: 'var(--surface-2)' }}>
      <Typography sx={{ fontSize: 15, fontWeight: 600, mb: 0.5 }}>
        Two-round judging · {currentRound === 1 ? 'Round 1 of 2' : 'Round 2 of 2 (finals)'}
      </Typography>
      {currentRound === 1 ? (
        <>
          <Typography sx={{ fontSize: 14, color: 'text.secondary', mb: 1.5, lineHeight: 1.6 }}>
            When the judges have scored round 1, advance the top {finalistsPerCategory} in each category (ties included).
            Their round 1 scores are kept, judges are re-opened, and they re-score only the finalists.
          </Typography>
          <Button
            variant="contained" disabled={pending || !canAdvance}
            onClick={() => {
              if (!window.confirm('Advance to finals? Finalists are chosen from the current scores and judges will be re-opened to re-score them.')) return
              start(async () => {
                const res = await advanceToFinals(competitionId)
                setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: `${res.finalists} finalists advanced. Judges can now score round 2.` })
              })
            }}
          >
            Advance to finals
          </Button>
        </>
      ) : (
        <Typography sx={{ fontSize: 14, color: 'text.secondary', lineHeight: 1.6 }}>
          Judges are re-scoring the finalists. Finalists rank above everyone else in the results; the other images keep their round 1 scores.
        </Typography>
      )}
      {msg && <Alert severity={msg.ok ? 'success' : 'error'} sx={{ mt: 1.5, py: 0 }}>{msg.text}</Alert>}
    </Box>
  )
}
