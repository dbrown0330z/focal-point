'use client'

import { useState, useTransition } from 'react'
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, MenuItem, Switch, TextField, Typography } from '@mui/material'
import { Band, FormDialog, Row } from '@/components/admin/forms'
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

const white = { '& .MuiOutlinedInput-root': { bgcolor: '#fff', fontSize: 15 }, width: '100%', maxWidth: 260 }

export type SetupDefaults = Partial<Pick<SetupValues,
  'submission_limit' | 'max_entries_per_category' | 'image_reuse_rule' | 'require_capture_date' | 'capture_date_window_months'
  | 'max_long_edge' | 'withdrawal_frees_slot' | 'score_min' | 'score_max' | 'allow_half_points' | 'blind_judging'>>

export function EditSetupDialog({
  id, status, entryCount, values, defaults, categories, entryCounts, open, onClose,
}: {
  id: string
  status: string
  entryCount: number
  values: SetupValues
  defaults?: SetupDefaults
  categories: { id: string; name: string }[]
  entryCounts: Record<string, number>
  open: boolean
  onClose: () => void
}) {
  const [v, setV]               = useState<SetupValues>(values)
  const [override, setOverride] = useState(false)
  const [catName, setCatName]   = useState('')
  const [error, setError]       = useState('')
  const [pending, start]        = useTransition()

  const set = <K extends keyof SetupValues>(k: K, val: SetupValues[K]) => setV(p => ({ ...p, [k]: val }))
  const num = (s: string) => (s === '' ? null : Number(s))
  const lock = (f: SetupField) => lockState(f, status, entryCount)
  const locked = (f: SetupField) => lock(f).state === 'locked'
  const anyOverrideNeeded = (Object.keys(v) as SetupField[]).some(k => v[k] !== values[k] && lock(k).state === 'override')
  const reason = (f: SetupField) => lock(f).reason || undefined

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
  const sw = (f: SetupField, key: keyof SetupValues) => (
    <Switch checked={!!v[key]} disabled={locked(f)} onChange={e => set(key, e.target.checked as never)} />
  )

  /** "Club default" / "Changed" tag for settings that come from Competitions > Defaults, with a one-click reset. */
  const tag = (...keys: (keyof SetupDefaults)[]) => {
    if (!defaults) return null
    const changed = keys.some(k => (v[k] ?? null) !== (defaults[k] ?? null))
    const canReset = changed && keys.every(k => !locked(k as SetupField))
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography component="span" sx={{ fontSize: 14, px: 1, py: '1px', borderRadius: '5px', border: '1px solid', whiteSpace: 'nowrap',
          borderColor: changed ? '#1A6FC4' : '#B0BACA', color: changed ? '#155AA3' : 'text.secondary' }}>
          {changed ? 'Changed for this competition' : 'Club default'}
        </Typography>
        {canReset && (
          <Button size="small" variant="text" onClick={() => keys.forEach(k => set(k, defaults[k] as never))}>Reset to default</Button>
        )}
      </Box>
    )
  }

  return (
    <FormDialog open={open} onClose={onClose} title="Edit competition setup"
      subtitle={entryCount > 0 ? `${entryCount} ${entryCount === 1 ? 'entry has' : 'entries have'} been submitted, so some settings are locked to protect them.` : 'Change how this competition is set up.'}
      actions={<>
        {anyOverrideNeeded && (
          <FormControlLabel sx={{ mr: 'auto' }} control={<Checkbox checked={override} onChange={e => setOverride(e.target.checked)} />}
            label={<Typography sx={{ fontSize: 14 }}>I understand these changes may affect existing entries</Typography>} />
        )}
        <Button variant="outlined" color="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={pending || (anyOverrideNeeded && !override)} onClick={save}>{pending ? 'Saving…' : 'Save changes'}</Button>
      </>}>

      <Band label="Entries" subLine="Categories and limits">
        <Row label="Categories"
          desc={canEditCats ? 'Categories save as you add or remove them. A category with entries can’t be removed.' : 'Locked once judging starts.'}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {categories.map(c => {
              const n = entryCounts[c.id] ?? 0
              return <Chip key={c.id} label={c.name} sx={{ fontSize: 14 }}
                onDelete={canEditCats && n === 0 ? () => catAction(() => removeCategory(c.id, id)) : undefined} />
            })}
          </Box>
          {canEditCats && (
            <Box sx={{ display: 'flex', gap: 1, width: '100%' }}>
              <TextField size="small" placeholder="Add a category" value={catName} onChange={e => setCatName(e.target.value)} sx={white}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); catAction(() => addCategory(id, catName), () => setCatName('')) } }} />
              <Button variant="outlined" color="secondary" disabled={pending || !catName.trim()}
                onClick={() => catAction(() => addCategory(id, catName), () => setCatName(''))}>Add</Button>
            </Box>
          )}
        </Row>
        <Row label="Entries per member" desc="How many images each member can enter." note={reason('submission_limit')}>
          <TextField size="small" type="number" value={v.submission_limit ?? ''} disabled={locked('submission_limit')}
            onChange={e => set('submission_limit', num(e.target.value))} sx={white} />
          {tag('submission_limit')}
        </Row>
        <Row label="Entries per category" desc="Leave blank for no limit." note={reason('max_entries_per_category')}>
          <TextField size="small" type="number" value={v.max_entries_per_category ?? ''} placeholder="No limit" disabled={locked('max_entries_per_category')}
            onChange={e => set('max_entries_per_category', num(e.target.value))} sx={white} />
          {tag('max_entries_per_category')}
        </Row>
        <Row label="Withdrawing an entry frees the slot" note={reason('withdrawal_frees_slot')}>{sw('withdrawal_frees_slot', 'withdrawal_frees_slot')}{tag('withdrawal_frees_slot')}</Row>
        <Row label="Members can add a note to the judge">{sw('allow_notes_to_judge', 'allow_notes_to_judge')}</Row>
      </Band>

      <Band label="Images" subLine="What members can enter">
        <Row label="Image reuse" desc="Whether an image can be entered more than once." note={reason('image_reuse_rule')}>
          <TextField select size="small" value={v.image_reuse_rule ?? 'unrestricted'} disabled={locked('image_reuse_rule')}
            onChange={e => set('image_reuse_rule', e.target.value)} sx={white}>
            {REUSE.map(([val, label]) => <MenuItem key={val} value={val} sx={{ fontSize: 15 }}>{label}</MenuItem>)}
          </TextField>
          {tag('image_reuse_rule')}
        </Row>
        <Row label="Require a capture date" desc="Members must have taken the photo recently." note={reason('require_capture_date')}>
          {sw('require_capture_date', 'require_capture_date')}
          {v.require_capture_date && (
            <TextField size="small" type="number" label="Within (months)" value={v.capture_date_window_months ?? ''} disabled={locked('capture_date_window_months')}
              onChange={e => set('capture_date_window_months', num(e.target.value))} sx={white} />
          )}
          {tag('require_capture_date', 'capture_date_window_months')}
        </Row>
        <Row label="Max image long edge (px)" desc="Larger images are resized." note={reason('max_long_edge')}>
          <TextField size="small" type="number" value={v.max_long_edge ?? ''} disabled={locked('max_long_edge')}
            onChange={e => set('max_long_edge', num(e.target.value))} sx={white} />
          {tag('max_long_edge')}
        </Row>
      </Band>

      <Band label="Judging" subLine="Scoring and judges">
        <Row label="Score range" desc="Lowest and highest score a judge can give." note={reason('score_min')}>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <TextField size="small" type="number" label="Lowest" value={v.score_min ?? ''} disabled={locked('score_min')}
              onChange={e => set('score_min', num(e.target.value))} sx={{ ...white, maxWidth: 120 }} />
            <TextField size="small" type="number" label="Highest" value={v.score_max ?? ''} disabled={locked('score_max')}
              onChange={e => set('score_max', num(e.target.value))} sx={{ ...white, maxWidth: 120 }} />
          </Box>
          {tag('score_min', 'score_max')}
        </Row>
        <Row label="Allow half points" note={reason('allow_half_points')}>{sw('allow_half_points', 'allow_half_points')}{tag('allow_half_points')}</Row>
        <Row label="Number of judges" note={reason('number_of_judges')}>
          <TextField size="small" type="number" value={v.number_of_judges ?? ''} disabled={locked('number_of_judges')}
            onChange={e => set('number_of_judges', num(e.target.value))} sx={white} />
        </Row>
        <Row label="Blind judging" desc="Hide member names from the judge." note={reason('blind_judging')}>{sw('blind_judging', 'blind_judging')}{tag('blind_judging')}</Row>
        <Row label="Instructions for the judge" desc="Shown to the judge when they open their link.">
          <TextField size="small" multiline minRows={3} fullWidth value={v.judge_instructions ?? ''}
            onChange={e => set('judge_instructions', e.target.value)} sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#fff', fontSize: 15 } }} />
        </Row>
      </Band>

      <Box sx={{ px: 4, py: 3, borderTop: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
          Dates and the results announcement are edited in the Schedule section of the competition page. The competition type, skill levels and number of rounds can’t be changed after creation.
        </Typography>
        {error && <Alert severity="error" sx={{ mt: 2, fontSize: 14 }}>{error}</Alert>}
      </Box>
    </FormDialog>
  )
}
