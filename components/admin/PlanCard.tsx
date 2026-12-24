'use client'

import { useState, useTransition } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import { PLANS } from '@/lib/billing/plans'
import { saveBilling } from '@/app/[clubSlug]/(admin)/admin/billing/actions'

type Props = {
  plan: string
  /** Set while on the free trial, e.g. "February 21, 2027". Payment isn't switched on yet. */
  trialEndDate: string | null
  openOnLoad?: boolean
}

export default function PlanCard({ plan: initialPlan, trialEndDate, openOnLoad = false }: Props) {
  const [open, setOpen]       = useState(openOnLoad)
  const [plan, setPlan]       = useState(initialPlan)
  const [saved, setSaved]     = useState(initialPlan)
  const [error, setError]     = useState<string | null>(null)
  const [pending, start]      = useTransition()

  const current = PLANS.find(p => p.id === saved) ?? PLANS[0]

  function save() {
    setError(null)
    start(async () => {
      const res = await saveBilling(plan)
      if (res.error) { setError(res.error); return }
      setSaved(plan)
      setOpen(false)
    })
  }

  return (
    <section id="plan">
      <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">Plan</h2>
      <div className="rounded-[10px] border border-border-default bg-surface-2 p-4">
        <p className="text-[15px] font-semibold text-content-primary">{current.name} · ${current.price}/year</p>
        <p className="mt-0.5 text-[14px] text-content-secondary">{current.members} members</p>
        <p className="mt-2 text-[14px] text-content-secondary">
          {trialEndDate ? `Free trial until ${trialEndDate}. No payment is needed until then.` : 'Card payment isn’t switched on yet.'}
        </p>
        <button onClick={() => setOpen(true)} className="mt-3 text-[14px] font-medium text-action-primary hover:underline">
          Change plan →
        </button>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: 'var(--font-lora), serif' }}>Change plan</DialogTitle>
        <DialogContent>
          <Box>
            <RadioGroup value={plan} onChange={e => setPlan(e.target.value)}>
              {PLANS.map(p => (
                <FormControlLabel key={p.id} value={p.id} control={<Radio />}
                  label={`${p.name} · $${p.price}/year · ${p.members} members`} />
              ))}
            </RadioGroup>

            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </Dialog>
    </section>
  )
}
