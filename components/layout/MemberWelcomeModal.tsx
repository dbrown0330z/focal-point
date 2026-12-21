'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from '@mui/material'
import PeopleIllustration from '@/components/illustrations/PeopleIllustration'
import { dismissMemberWelcome } from '@/app/[clubSlug]/(admin)/admin/welcome-actions'

export default function MemberWelcomeModal({ name, clubName, clubSlug, autoOpen }: { name: string; clubName: string; clubSlug: string; autoOpen: boolean }) {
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
        <Typography id="member-welcome-title" component="h2" sx={{ fontWeight: 700, fontSize: 26, textAlign: 'center', mb: 1 }}>
          Hi {name}! We&apos;re so glad you&apos;re here.
        </Typography>
        <Typography sx={{ fontSize: 16, color: 'text.secondary', textAlign: 'center', mb: 3 }}>
          It&apos;s great to have {clubName} giving Focal Point a try.
        </Typography>

        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          This is the site your club members will see. They won&apos;t see it until you activate the member portal in the admin area, so take all the time you need to get it working exactly the way you want.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          As you configure the admin area, you can flip back to this view to see how things will ultimately look to your members. Go back and forth as many times as you like.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1 }}>Some suggestions:</Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 5, fontSize: 15, listStyleType: 'disc', '& li': { display: 'list-item', mb: 0.25 } }}>
          {suggestions.map((s, i) => <li key={i}>{s}</li>)}
        </Box>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          Once you&apos;re confident with the setup here, click <strong>Activate member portal</strong> in the admin area. At that point you can invite existing members to set up accounts and/or share the link to register.
        </Typography>
        <Typography sx={{ fontSize: 15 }}>
          Questions? Check out the <a href={`/${clubSlug}/help`}>help area</a>.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', px: 3, pb: 4 }}>
        <Button variant="contained" size="large" onClick={close}>Let&apos;s get started!</Button>
      </DialogActions>
    </Dialog>
  )
}
