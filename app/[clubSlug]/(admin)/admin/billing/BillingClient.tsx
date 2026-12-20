'use client'

import { useState, useTransition } from 'react'
import { Alert, Box, Button, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import { CHARITIES, DONATION_PERCENT } from '@/lib/marketing/config'
import { PLANS } from '@/lib/billing/plans'
import { saveBilling } from './actions'

export default function BillingClient({ initialPlan, initialCharity }: { initialPlan: string; initialCharity: string | null }) {
  const [plan, setPlan]       = useState(initialPlan)
  const [charity, setCharity] = useState(initialCharity ?? '')
  const [msg, setMsg]         = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [pending, start]      = useTransition()

  function save() {
    setMsg(null)
    start(async () => {
      const res = await saveBilling(plan, charity)
      setMsg(res.error ? { type: 'error', text: res.error } : { type: 'success', text: 'Saved.' })
    })
  }

  return (
    <Box sx={{ maxWidth: 720 }}>
      <AdminPageHeader title="Plan &amp; Giving" subtitle="Choose your plan and the charity your club supports." />

      <Typography variant="h6" sx={{ mb: 1 }}>Plan</Typography>
      <RadioGroup value={plan} onChange={e => setPlan(e.target.value)} sx={{ mb: 4 }}>
        {PLANS.map(p => (
          <FormControlLabel key={p.id} value={p.id} control={<Radio />}
            label={`${p.name} · $${p.price}/year · ${p.members} members`} />
        ))}
      </RadioGroup>

      <Typography variant="h6" sx={{ mb: 0.5 }}>Charity</Typography>
      <Typography sx={{ mb: 1, color: 'text.secondary' }}>
        {DONATION_PERCENT}% of your subscription fee goes to the charity you choose, to promote photography and grow the craft.
      </Typography>
      <RadioGroup value={charity} onChange={e => setCharity(e.target.value)} sx={{ mb: 4 }}>
        {CHARITIES.map(c => (
          <FormControlLabel key={c.id} value={c.id} control={<Radio />} label={c.name} />
        ))}
      </RadioGroup>

      <Typography variant="h6" sx={{ mb: 1 }}>Payment</Typography>
      <Alert severity="info" sx={{ mb: 3 }}>
        Card payment isn&apos;t switched on yet. Your trial includes everything, and you&apos;ll add payment here before it ends.
      </Alert>

      {msg && <Alert severity={msg.type} sx={{ mb: 2 }}>{msg.text}</Alert>}
      <Button variant="contained" onClick={save} disabled={pending || !charity}>
        {pending ? 'Saving…' : 'Save'}
      </Button>
    </Box>
  )
}
