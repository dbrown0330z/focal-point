'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { BrandLockup } from '@/components/brand/BrandLockup'
import { dismissMemberWelcome } from '@/app/[clubSlug]/(admin)/admin/welcome-actions'

export default function MemberWelcomeModal({ name, clubSlug, autoOpen }: { name: string; clubSlug: string; autoOpen: boolean }) {
  // ?welcome=1 replays the modal on demand (the gate only renders it for admins)
  const forced = useSearchParams().get('welcome') === '1'
  const [open, setOpen] = useState(autoOpen || forced)
  const [, startTransition] = useTransition()

  function close() {
    setOpen(false)
    startTransition(() => { void dismissMemberWelcome() })
  }

  const suggestions = [
    <>Customize the homepage <em>(admin)</em></>,
    <>Add an event to the <a href={`/${clubSlug}/calendar`}>calendar</a></>,
    <>Create and schedule a competition <em>(admin)</em></>,
    <>Add some club resources <em>(admin)</em></>,
    <>Finish creating your <a href={`/${clubSlug}/profile`}>profile</a></>,
  ]

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth aria-labelledby="member-welcome-title">
      <DialogTitle id="member-welcome-title" sx={{ fontWeight: 700, fontSize: 22, pb: 0.5 }}>
        Hi {name}!
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          This is the site your club members will see. But they won&apos;t see it until you activate this area in the admin portal.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          As you configure the admin portal, you can flip back to this view to see how things will ultimately look to your members. Go back and forth as many times as needed until you feel like you&apos;ve got it where you want it.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1 }}>Some suggestions:</Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 3, fontSize: 15, listStyleType: 'disc', '& li': { display: 'list-item' } }}>
          {suggestions.map((s, i) => <li key={i}>{s}</li>)}
        </Box>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          Once you&apos;re confident with the setup here, click <strong>Activate</strong> in the admin area. At that point you can invite existing members to set up accounts here and/or share the link to register.
        </Typography>
        <Typography sx={{ fontSize: 15 }}>
          Check out the <a href={`/${clubSlug}/help`}>help area</a> if you have questions!
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <BrandLockup style="multicolor" height={32} />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="contained" onClick={close}>Got it</Button>
      </DialogActions>
    </Dialog>
  )
}
