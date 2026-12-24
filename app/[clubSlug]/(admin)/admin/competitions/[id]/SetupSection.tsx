'use client'

import { useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Typography } from '@mui/material'
import { EditSetupDialog, type SetupValues, type SetupDefaults } from './EditSetupDialog'

type Row = { label: string; value: string }
export type SetupGroup = { title: string; rows: Row[] }

/** Read-only summary of how the competition was configured, grouped like the wizard. Collapsed by default. */
export function SetupSection({
  id, status, entryCount, values, defaults, categories, entryCounts, summary, columns,
}: {
  id: string
  status: string
  entryCount: number
  values: SetupValues
  defaults?: SetupDefaults
  categories: { id: string; name: string }[]
  entryCounts: Record<string, number>
  summary: string
  columns: SetupGroup[][]
}) {
  const [editing, setEditing] = useState(false)
  return (
    <Accordion disableGutters elevation={0} sx={{ border: '1px solid var(--border-default)', borderRadius: '8px !important', '&:before': { display: 'none' } }}>
      <AccordionSummary
        expandIcon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>}
        sx={{ px: 3, '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, flexWrap: 'wrap' } }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}>How this competition is set up</Typography>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{summary}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 3, pb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
          <Button variant="outlined" color="secondary" onClick={() => setEditing(true)}>Edit setup</Button>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, columnGap: 5, rowGap: 3 }}>
          {columns.map((groups, ci) => (
            <Box key={ci} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {groups.map(g => (
                <Box key={g.title}>
                  <Typography sx={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary', pb: 1, mb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>{g.title}</Typography>
                  <Box component="dl" sx={{ m: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {g.rows.map(r => (
                      <Box key={r.label}>
                        <Typography component="dt" sx={{ fontSize: 14, color: 'text.secondary' }}>{r.label}</Typography>
                        <Typography component="dd" sx={{ fontSize: 15, color: 'text.primary', m: 0, fontWeight: 500 }}>{r.value}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </AccordionDetails>
      {editing && (
        <EditSetupDialog open id={id} status={status} entryCount={entryCount} values={values} defaults={defaults}
          categories={categories} entryCounts={entryCounts} onClose={() => setEditing(false)} />
      )}
    </Accordion>
  )
}
