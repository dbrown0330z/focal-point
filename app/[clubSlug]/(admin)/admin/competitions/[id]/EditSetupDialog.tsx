'use client'

import { useState, useTransition } from 'react'
import {
  Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, MenuItem, Switch, TextField, Typography,
} from '@mui/material'
import { lockState, type SetupField } from '@/lib/competitions/setup-locks'
import { addCategory, removeCategory } from '../actions'
import { updateCompetitionSetup, type SetupChanges } from './setup-actions'

export type SetupValues = {
  submission_limit: number | null
  max_entries_per_category: number | null
  image_reuse_rule: string | null
  require_capture_date: boolean
  capture_date_window_months: number | null
  max_long_edge: number | null
  withdrawal_frees_slot: boolean
  allow_notes_to_judge: boolean
  judge_instructions: string | null
  score_min: number | null
  score_max: number | null
  allow_half_points: boolean
  number_of_judges: number | null
  blind_judging: boolean
}

const REUSE = [
  ['unrestricted', 'Unrestricted'],
  ['once_per_type', 'Once per competition type'],
  ['once_per_season', 'Once per season'],
  ['once_ever', 'Once ever'],
]

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary', mb: 1.5 }}>{title}</Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{children}</Box>
    </Box>
  )
}

export function EditSetupDialog({
  id, status, entryCount, values, categories, entryCounts, open, onClose,
}: {
  id: string
  status: string
  entryCount: number
  values: SetupValues
  categories: { id: string; name: string }[]
  entryCounts: Record<string, number>
  open: boolean
  onClose: () => void
}) {
  const [v, setV]             = useState<SetupValues>(values)
  const [override, setOverride] = useState(false)
  const [catName, setCatName] = useState('')
  const [error, setError]     = useState('')
  const [pending, start]      = useTransition()

  const set = <K extends keyof SetupValues>(k: K, val: SetupValues[K]) => setV(p => ({ ...p, [k]: val }))
  const num = (s: string) => (s === '' ? null : Number(s))
  const lock = (f: SetupField) => lockState(f, status, entryCount)
  const anyOverrideNeeded = (Object.keys(v) as SetupField[]).some(
    k => v[k] !== values[k] && lock(k).state === 'override',
  )

  function field(f: SetupField, input: (disabled: boolean) => React.ReactNode) {
    const l = lock(f)
    return (
      <Box key={f}>
        {input(l.state === 'locked')}
        {l.reason && (
          <Typography sx={{ fontSize: 14, color: l.state === 'locked' ? 'text.secondary' : 'warning.dark', mt: 0.5 }}>{l.reason}</Typography>
        )}
      </Box>
    )
  }

  function save() {
    setError('')
    const changes: SetupChanges = {}
    for (const k of Object.keys(v) as SetupField[]) if (v[k] !== values[k]) changes[k] = v[k]
    start(async () => {
      const res = await updateCompetitionSetup(id, changes, override)
      if (res.error) setError(res.error); else onClose()
    })
  }

  function catAction(fn: () => Promise<{ error?: string }>, after?: () => void) {
    setError('')
    start(async () => { const r = await fn(); if (r.error) setError(r.error); else after?.() })
  }

  const canEditCats = ['draft', 'scheduled', 'open'].includes(status)

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontSize: 20, fontWeight: 600 }}>Edit competition setup</DialogTitle>
      <DialogContent dividers>
        {entryCount > 0 && (
          <Alert severity="info" sx={{ mb: 2, fontSize: 14 }}>
            {entryCount} {entryCount === 1 ? 'entry has' : 'entries have'} been submitted. Some settings are locked to protect those entries.
          </Alert>
        )}

        <Group title="Entries and categories">
          <Box>
            <Typography sx={{ fontSize: 14, color: 'text.secondary', mb: 1 }}>
              Categories {canEditCats ? 'save as you add or remove them. A category with entries can’t be removed.' : 'are locked once judging starts.'}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
              {categories.map(c => {
                const n = entryCounts[c.id] ?? 0
                return (
                  <Chip key={c.id} label={c.name} sx={{ fontSize: 14 }}
                    onDelete={canEditCats && n === 0 ? () => catAction(() => removeCategory(c.id, id)) : undefined} />
                )
              })}
            </Box>
            {canEditCats && (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField size="small" label="Add a category" value={catName} onChange={e => setCatName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); catAction(() => addCategory(id, catName), () => setCatName('')) } }} />
                <Button variant="outlined" color="secondary" disabled={pending || !catName.trim()}
                  onClick={() => catAction(() => addCategory(id, catName), () => setCatName(''))}>Add</Button>
              </Box>
            )}
          </Box>
          {field('submission_limit', () => (
            <TextField size="small" type="number" label="Entries per member" value={v.submission_limit ?? ''} disabled={lock('submission_limit').state === 'locked'}
              onChange={e => set('submission_limit', num(e.target.value))} sx={{ maxWidth: 220 }} />
          ))}
          {field('max_entries_per_category', () => (
            <TextField size="small" type="number" label="Entries per category" value={v.max_entries_per_category ?? ''} placeholder="No limit"
              disabled={lock('max_entries_per_category').state === 'locked'}
              onChange={e => set('max_entries_per_category', num(e.target.value))} sx={{ maxWidth: 220 }} slotProps={{ inputLabel: { shrink: true } }} />
          ))}
        </Group>

        <Group title="Image rules">
          {field('image_reuse_rule', d => (
            <TextField select size="small" label="Image reuse" value={v.image_reuse_rule ?? 'unrestricted'} disabled={d}
              onChange={e => set('image_reuse_rule', e.target.value)} sx={{ maxWidth: 280 }}>
              {REUSE.map(([val, label]) => <MenuItem key={val} value={val}>{label}</MenuItem>)}
            </TextField>
          ))}
          {field('require_capture_date', d => (
            <FormControlLabel control={<Switch checked={v.require_capture_date} disabled={d} onChange={e => set('require_capture_date', e.target.checked)} />}
              label={<Typography sx={{ fontSize: 14 }}>Require a capture date</Typography>} />
          ))}
          {v.require_capture_date && field('capture_date_window_months', d => (
            <TextField size="small" type="number" label="Photo must be taken within (months)" value={v.capture_date_window_months ?? ''} disabled={d}
              onChange={e => set('capture_date_window_months', num(e.target.value))} sx={{ maxWidth: 280 }} />
          ))}
          {field('max_long_edge', d => (
            <TextField size="small" type="number" label="Max image long edge (px)" value={v.max_long_edge ?? ''} disabled={d}
              onChange={e => set('max_long_edge', num(e.target.value))} sx={{ maxWidth: 280 }} />
          ))}
          {field('withdrawal_frees_slot', d => (
            <FormControlLabel control={<Switch checked={v.withdrawal_frees_slot} disabled={d} onChange={e => set('withdrawal_frees_slot', e.target.checked)} />}
              label={<Typography sx={{ fontSize: 14 }}>Withdrawing an entry frees the slot</Typography>} />
          ))}
          {field('allow_notes_to_judge', d => (
            <FormControlLabel control={<Switch checked={v.allow_notes_to_judge} disabled={d} onChange={e => set('allow_notes_to_judge', e.target.checked)} />}
              label={<Typography sx={{ fontSize: 14 }}>Members can add a note to the judge</Typography>} />
          ))}
        </Group>

        <Group title="Judging">
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {field('score_min', d => (
              <TextField size="small" type="number" label="Lowest score" value={v.score_min ?? ''} disabled={d}
                onChange={e => set('score_min', num(e.target.value))} sx={{ width: 140 }} />
            ))}
            {field('score_max', d => (
              <TextField size="small" type="number" label="Highest score" value={v.score_max ?? ''} disabled={d}
                onChange={e => set('score_max', num(e.target.value))} sx={{ width: 140 }} />
            ))}
            {field('number_of_judges', d => (
              <TextField size="small" type="number" label="Number of judges" value={v.number_of_judges ?? ''} disabled={d}
                onChange={e => set('number_of_judges', num(e.target.value))} sx={{ width: 160 }} />
            ))}
          </Box>
          {field('allow_half_points', d => (
            <FormControlLabel control={<Switch checked={v.allow_half_points} disabled={d} onChange={e => set('allow_half_points', e.target.checked)} />}
              label={<Typography sx={{ fontSize: 14 }}>Allow half points</Typography>} />
          ))}
          {field('blind_judging', d => (
            <FormControlLabel control={<Switch checked={v.blind_judging} disabled={d} onChange={e => set('blind_judging', e.target.checked)} />}
              label={<Typography sx={{ fontSize: 14 }}>Blind judging (hide member names)</Typography>} />
          ))}
          {field('judge_instructions', d => (
            <TextField size="small" multiline minRows={2} fullWidth label="Instructions for the judge" value={v.judge_instructions ?? ''} disabled={d}
              onChange={e => set('judge_instructions', e.target.value)} />
          ))}
        </Group>

        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Dates and the results event are edited in the Schedule section on this page. The competition type, skill levels and number of rounds can’t be changed after creation.
        </Typography>

        {anyOverrideNeeded && (
          <FormControlLabel sx={{ mt: 2 }}
            control={<Checkbox checked={override} onChange={e => setOverride(e.target.checked)} />}
            label={<Typography sx={{ fontSize: 14 }}>I understand these changes may affect existing entries</Typography>} />
        )}
        {error && <Alert severity="error" sx={{ mt: 2, fontSize: 14 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" color="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={pending || (anyOverrideNeeded && !override)} onClick={save}>{pending ? 'Saving…' : 'Save changes'}</Button>
      </DialogActions>
    </Dialog>
  )
}
