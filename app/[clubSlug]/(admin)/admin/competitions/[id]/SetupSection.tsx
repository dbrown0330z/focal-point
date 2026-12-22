'use client'

import { useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Chip, Typography } from '@mui/material'
import { EditSetupDialog, type SetupValues } from './EditSetupDialog'

type Row = { label: string; value: string }

/** Read-only summary of how the competition was configured. Collapsed by default. */
export function SetupSection({
  id, status, entryCount, values, categories, entryCounts, perMember, perCategory, rows,
}: {
  id: string
  status: string
  entryCount: number
  values: SetupValues
  categories: { id: string; name: string }[]
  entryCounts: Record<string, number>
  perMember: number | null
  perCategory: number | null
  rows: Row[]
}) {
  const [editing, setEditing] = useState(false)
  const limits = `${perMember ?? '—'} per member${perCategory ? `, ${perCategory} per category` : ', no per-category limit'}`
  const all: Row[] = [
    { label: 'Entry limits', value: limits },
    ...rows,
  ]
  return (
    <Accordion disableGutters elevation={0} sx={{ border: '1px solid var(--border-default)', borderRadius: '8px !important', '&:before': { display: 'none' } }}>
      <AccordionSummary
        expandIcon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>}
        sx={{ px: 2.5, '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, flexWrap: 'wrap' } }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}>How this competition is set up</Typography>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          {categories.length} categor{categories.length === 1 ? 'y' : 'ies'} · {limits}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 2.5, pb: 2.5 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary', mb: 1 }}>Categories</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
          {categories.length === 0 && (
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>No categories yet. Members can’t enter until one is added.</Typography>
          )}
          {categories.map(c => {
            const n = entryCounts[c.id] ?? 0
            return <Chip key={c.id} label={`${c.name}${n ? ` · ${n} entr${n === 1 ? 'y' : 'ies'}` : ''}`} sx={{ fontSize: 14, color: 'text.primary' }} />
          })}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
          <Button variant="outlined" color="secondary" onClick={() => setEditing(true)}>Edit setup</Button>
        </Box>
        <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'minmax(180px, auto) 1fr', columnGap: 3, rowGap: 1 }}>
          {all.map(r => (
            <Box key={r.label} sx={{ display: 'contents' }}>
              <Typography component="dt" sx={{ fontSize: 14, color: 'text.secondary' }}>{r.label}</Typography>
              <Typography component="dd" sx={{ fontSize: 14, color: 'text.primary', m: 0 }}>{r.value}</Typography>
            </Box>
          ))}
        </Box>
      </AccordionDetails>
      {editing && (
        <EditSetupDialog open id={id} status={status} entryCount={entryCount} values={values}
          categories={categories} entryCounts={entryCounts} onClose={() => setEditing(false)} />
      )}
    </Accordion>
  )
}
