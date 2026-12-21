'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from '@mui/material'
import PeopleIllustration from '@/components/illustrations/PeopleIllustration'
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
      <DialogContent sx={{ pt: 6, px: { xs: 4, sm: 7 }, pb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
          <PeopleIllustration width={240} />
        </Box>
        <Typography
          id="member-welcome-title"
          component="h2"
          sx={{ fontFamily: 'var(--font-lora), Georgia, serif', fontWeight: 700, fontSize: 22, textAlign: 'center', mb: 0.5 }}
        >
          Hi again, {name}!
        </Typography>
        <Typography sx={{ fontSize: 15, color: 'text.secondary', textAlign: 'center', mb: 3 }}>
          You&apos;re now in the member portal area
        </Typography>

        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          This is the site your club members will see. <strong>But</strong> they won&apos;t see it until you activate it in the admin area. As you configure things in admin, you can flip back and forth as many times as needed.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1 }}>Some suggestions:</Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 5, fontSize: 15, listStyleType: 'disc', '& li': { display: 'list-item', mb: 0.25 } }}>
          {suggestions.map((s, i) => <li key={i}>{s}</li>)}
        </Box>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          Once you&apos;re OK with what you&apos;re seeing here, click &lsquo;Activate member portal&rsquo; in the admin area. Until that happens, members will only see an under construction page if they try to access this area.
        </Typography>
        <Typography sx={{ fontSize: 15 }}>
          Questions? Check out the <a href={`/${clubSlug}/help`}>help area</a>.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', px: 3, pb: 4 }}>
        <Button variant="contained" size="large" onClick={close}>Got it!</Button>
      </DialogActions>
    </Dialog>
  )
}
