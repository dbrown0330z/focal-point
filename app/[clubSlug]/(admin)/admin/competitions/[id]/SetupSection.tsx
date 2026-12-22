'use client'

import { useState, useTransition } from 'react'
import { Box, Button, Chip, Divider, TextField, Typography } from '@mui/material'
import { addCategory, removeCategory, updateEntryLimits } from '../actions'

type Row = { label: string; value: string }

export function SetupSection({
  id, editable, categories, entryCounts, perMember, perCategory, rows,
}: {
  id: string
  editable: boolean
  categories: { id: string; name: string }[]
  entryCounts: Record<string, number>
  perMember: number | null
  perCategory: number | null
  rows: Row[]
}) {
  const [name, setName]       = useState('')
  const [member, setMember]   = useState(String(perMember ?? ''))
  const [cat, setCat]         = useState(perCategory ? String(perCategory) : '')
  const [error, setError]     = useState('')
  const [saved, setSaved]     = useState(false)
  const [pending, start]      = useTransition()

  function run(fn: () => Promise<{ error?: string }>, after?: () => void) {
    setError(''); setSaved(false)
    start(async () => {
      const res = await fn()
      if (res.error) setError(res.error); else { after?.(); setSaved(true) }
    })
  }

  const limitsChanged = member !== String(perMember ?? '') || cat !== (perCategory ? String(perCategory) : '')

  return (
    <Box sx={{ border: '1px solid var(--border-default)', borderRadius: '8px', p: 2.5, bgcolor: 'var(--surface-2)' }}>
      <Typography sx={{ fontSize: 14, fontWeight: 700, mb: 1 }}>Categories</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: editable ? 1.5 : 0 }}>
        {categories.length === 0 && <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>No categories yet. Members can’t enter until you add at least one.</Typography>}
        {categories.map(c => {
          const n = entryCounts[c.id] ?? 0
          return (
            <Chip
              key={c.id} label={`${c.name}${n ? ` · ${n}` : ''}`} sx={{ fontSize: 14 }}
              onDelete={editable && n === 0 ? () => run(() => removeCategory(c.id, id)) : undefined}
            />
          )
        })}
      </Box>
      {editable && (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <TextField size="small" label="Add a category" value={name} onChange={e => setName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); run(() => addCategory(id, name), () => setName('')) } }} />
          <Button variant="outlined" color="secondary" disabled={pending || !name.trim()}
            onClick={() => run(() => addCategory(id, name), () => setName(''))}>Add</Button>
        </Box>
      )}

      <Divider sx={{ my: 2 }} />
      <Typography sx={{ fontSize: 14, fontWeight: 700, mb: 1 }}>Entry limits</Typography>
      {editable ? (
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField size="small" type="number" label="Per member" value={member} onChange={e => setMember(e.target.value)} sx={{ width: 140 }} />
          <TextField size="small" type="number" label="Per category" value={cat} placeholder="No limit"
            onChange={e => setCat(e.target.value)} sx={{ width: 140 }} slotProps={{ inputLabel: { shrink: true } }} />
          <Button variant="contained" disabled={pending || !limitsChanged}
            onClick={() => run(() => updateEntryLimits(id, Number(member), cat === '' ? null : Number(cat)))}>Save</Button>
        </Box>
      ) : (
        <Typography sx={{ fontSize: 14 }}>
          {perMember ?? '—'} per member{perCategory ? `, ${perCategory} per category` : ', no per-category limit'}
        </Typography>
      )}
      {error && <Typography sx={{ fontSize: 14, color: 'error.main', mt: 1 }}>{error}</Typography>}
      {saved && !error && <Typography sx={{ fontSize: 14, color: 'success.main', mt: 1 }}>Saved</Typography>}
      {!editable && (
        <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 1 }}>Categories and limits are locked once judging starts.</Typography>
      )}

      <Divider sx={{ my: 2 }} />
      <Typography sx={{ fontSize: 14, fontWeight: 700, mb: 1 }}>Rules</Typography>
      <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'minmax(160px, auto) 1fr', columnGap: 3, rowGap: 0.75 }}>
        {rows.map(r => (
          <Box key={r.label} sx={{ display: 'contents' }}>
            <Typography component="dt" sx={{ fontSize: 14, color: 'text.secondary' }}>{r.label}</Typography>
            <Typography component="dd" sx={{ fontSize: 14, m: 0 }}>{r.value}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  )
}
