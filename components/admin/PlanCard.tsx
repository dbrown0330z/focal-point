'use client'

import { useState, useTransition } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import { CHARITIES, DONATION_PERCENT } from '@/lib/marketing/config'
import { PLANS } from '@/lib/billing/plans'
import { saveBilling } from '@/app/[clubSlug]/(admin)/admin/billing/actions'

type Props = {
  plan: string
  charity: string | null
  /** Set while on the free trial, e.g. "February 21, 2027". Payment isn't switched on yet. */
  trialEndDate: string | null
  openOnLoad?: boolean
}

export default function PlanCard({ plan: initialPlan, charity: initialCharity, trialEndDate, openOnLoad = false }: Props) {
  const [open, setOpen]       = useState(openOnLoad)
  const [plan, setPlan]       = useState(initialPlan)
  const [charity, setCharity] = useState(initialCharity ?? '')
  const [saved, setSaved]     = useState({ plan: initialPlan, charity: initialCharity ?? '' })
  const [error, setError]     = useState<string | null>(null)
  const [pending, start]      = useTransition()

  const current     = PLANS.find(p => p.id === saved.plan) ?? PLANS[0]
  const charityName = CHARITIES.find(c => c.id === saved.charity)?.name ?? null

  function save() {
    setError(null)
    start(async () => {
      const res = await saveBilling(plan, charity)
      if (res.error) { setError(res.error); return }
      setSaved({ plan, charity })
      setOpen(false)
    })
  }

  return (
    <section id="plan">
      <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.07em] text-content-tertiary">Plan &amp; giving</h2>
      <div className="rounded-[10px] border border-border-default bg-surface-2 p-4">
        <p className="text-[15px] font-semibold text-content-primary">{current.name} · ${current.price}/year</p>
        <p className="mt-0.5 text-[14px] text-content-secondary">{current.members} members</p>
        <p className="mt-2 text-[14px] text-content-secondary">
          {trialEndDate ? `Free trial until ${trialEndDate}. No payment is needed until then.` : 'Card payment isn’t switched on yet.'}
        </p>
        <p className="mt-2 text-[14px] text-content-secondary">
          {charityName ? `${DONATION_PERCENT}% of your fee supports ${charityName}.` : 'No charity chosen yet.'}
        </p>
        <button onClick={() => setOpen(true)} className="mt-3 text-[14px] font-medium text-action-primary hover:underline">
          Change plan or charity →
        </button>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: 'var(--font-lora), serif' }}>Plan &amp; giving</DialogTitle>
        <DialogContent>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>Plan</Typography>
            <RadioGroup value={plan} onChange={e => setPlan(e.target.value)} sx={{ mb: 3 }}>
              {PLANS.map(p => (
                <FormControlLabel key={p.id} value={p.id} control={<Radio />}
                  label={`${p.name} · $${p.price}/year · ${p.members} members`} />
              ))}
            </RadioGroup>

            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>Charity</Typography>
            <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>
              {DONATION_PERCENT}% of your subscription fee goes to the charity you choose, to promote photography and grow the craft.
            </Typography>
            <RadioGroup value={charity} onChange={e => setCharity(e.target.value)}>
              {CHARITIES.map(c => (
                <FormControlLabel key={c.id} value={c.id} control={<Radio />} label={c.name} />
              ))}
            </RadioGroup>

            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={pending || !charity}>{pending ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </Dialog>
    </section>
  )
}
