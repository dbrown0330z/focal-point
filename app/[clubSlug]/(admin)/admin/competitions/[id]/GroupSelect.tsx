'use client'

import { useState, useTransition } from 'react'
import { MenuItem, TextField, Typography } from '@mui/material'
import { setCompetitionGroup } from '../actions'

export function GroupSelect({ competitionId, groupId, groups }: {
  competitionId: string
  groupId: string | null
  groups: { id: string; name: string }[]
}) {
  const [value, setValue] = useState(groupId ?? '')
  const [error, setError] = useState('')
  const [pending, start]  = useTransition()

  return (
    <div>
      <TextField
        select size="small" label="Club year" value={value} disabled={pending}
        onChange={e => {
          const next = e.target.value
          setValue(next)
          start(async () => {
            const res = await setCompetitionGroup(competitionId, next || null)
            setError(res.error ?? '')
          })
        }}
        sx={{ minWidth: 220 }}
        helperText="Results and standings for this club year include this competition."
      >
        <MenuItem value="">Not in a club year</MenuItem>
        {groups.map(g => <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>)}
      </TextField>
      {error && <Typography sx={{ fontSize: 14, color: 'error.main', mt: 0.5 }}>{error}</Typography>}
    </div>
  )
}
