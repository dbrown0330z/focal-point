'use client'

import type { ReactNode, MouseEvent } from 'react'
import { Box, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, OutlinedInput, Typography } from '@mui/material'

/**
 * Shared layout for admin dialogs and forms, modelled on the competition wizard:
 * a Band (label on the left, rows on the right), divided Rows (label and description left, control right),
 * white inputs, and date/time fields that open their picker when clicked anywhere.
 */

export function FormDialog({
  open, onClose, title, subtitle, children, actions, maxWidth = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  actions: ReactNode
  maxWidth?: 'sm' | 'md' | 'lg'
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth} scroll="paper"
      slotProps={{ paper: { sx: { borderRadius: '12px' } } }}>
      <DialogTitle component="div" sx={{ px: 4, pt: 3.5, pb: 2, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography component="h2" sx={{ fontSize: 24, fontWeight: 600, color: 'text.primary', fontFamily: 'var(--font-lora), Georgia, serif' }}>{title}</Typography>
          {subtitle && <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 0.5 }}>{subtitle}</Typography>}
        </Box>
        <IconButton aria-label="Close" onClick={onClose} size="small" sx={{ mt: -0.5 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" /></svg>
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0, bgcolor: 'background.paper' }}>{children}</DialogContent>
      <DialogActions sx={{ px: 4, py: 2.5, gap: 1 }}>{actions}</DialogActions>
    </Dialog>
  )
}

export function Band({ label, subLine, children }: { label: string; subLine?: string; children: ReactNode }) {
  return (
    <Box sx={{
      display: 'grid', gridTemplateColumns: { xs: '1fr', md: '200px minmax(0, 1fr)' }, columnGap: 4, rowGap: 1.5,
      px: 4, py: 3.5, '& + &': { borderTop: '1px solid', borderColor: 'divider' },
    }}>
      <Box>
        <Typography sx={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}>{label}</Typography>
        {subLine && <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 0.5 }}>{subLine}</Typography>}
      </Box>
      <Box sx={{ '& > * + *': { borderTop: '1px solid', borderColor: 'divider', mt: 2.5, pt: 2.5 } }}>{children}</Box>
    </Box>
  )
}

export function Row({ label, desc, children, note }: { label: string; desc?: string; children?: ReactNode; note?: string }) {
  return (
    <Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) minmax(0, 300px)' }, columnGap: 3, rowGap: 1, alignItems: 'start' }}>
        <Box>
          <Typography sx={{ fontSize: 15, fontWeight: 600, color: 'text.primary' }}>{label}</Typography>
          {desc && <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 0.5, lineHeight: 1.5 }}>{desc}</Typography>}
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}>{children}</Box>
      </Box>
      {note && <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 1 }}>{note}</Typography>}
    </Box>
  )
}

function openPicker(e: MouseEvent<HTMLInputElement | HTMLTextAreaElement>) {
  try { (e.currentTarget as HTMLInputElement).showPicker?.() } catch { /* picker needs a user gesture; ignore */ }
}

const fieldSx = {
  bgcolor: '#fff',
  '& input': { fontSize: 15, fontFamily: 'inherit', cursor: 'pointer' },
  '& .MuiOutlinedInput-notchedOutline': { borderRadius: '8px' },
}

export function DateInput({ value, onChange, min, max, width = 200 }: {
  value: string; onChange: (v: string) => void; min?: string; max?: string; width?: number
}) {
  return (
    <OutlinedInput size="small" type="date" value={value} onChange={e => onChange(e.target.value)}
      inputProps={{ min, max, onClick: openPicker }} sx={{ ...fieldSx, width }} />
  )
}

export function TimeInput({ value, onChange, width = 160 }: { value: string; onChange: (v: string) => void; width?: number }) {
  return (
    <OutlinedInput size="small" type="time" value={value} onChange={e => onChange(e.target.value)}
      inputProps={{ onClick: openPicker }} sx={{ ...fieldSx, width }} />
  )
}

export const whiteFieldSx = { '& .MuiOutlinedInput-root': { bgcolor: '#fff' } }
