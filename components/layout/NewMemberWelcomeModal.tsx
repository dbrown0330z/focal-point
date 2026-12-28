'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from '@mui/material'
import PeopleIllustration from '@/components/illustrations/PeopleIllustration'
import { dismissNewMemberWelcome } from '@/app/[clubSlug]/(member)/welcome-actions'

type Props = {
  firstName: string
  clubName: string
  clubSlug: string
  autoOpen: boolean
  showCalendar: boolean
  showDirectory: boolean
  showResources: boolean
}

export default function NewMemberWelcomeModal({ firstName, clubName, clubSlug, autoOpen, showCalendar, showDirectory, showResources }: Props) {
  // ?welcome=1 replays it on demand
  const forced = useSearchParams().get('welcome') === '1'
  const [open, setOpen] = useState(autoOpen || forced)
  const [, startTransition] = useTransition()
  const base = `/${clubSlug}`

  function close() {
    setOpen(false)
    startTransition(() => { void dismissNewMemberWelcome() })
  }

  const steps: { title: string; text: string; href: string }[] = [
    ...(showCalendar ? [{ title: 'Check the calendar', text: 'Upcoming meetings, events and competition deadlines.', href: `${base}/calendar` }] : []),
    { title: 'See the current competition', text: 'Find out what is open and when entries close.', href: `${base}/competitions` },
    { title: 'Add images to your library', text: 'Upload a few photos so they are ready to enter.', href: `${base}/library` },
    ...(showDirectory ? [{ title: 'Meet your fellow members', text: 'Browse the member list.', href: `${base}/our-club/members` }] : []),
    ...(showResources ? [{ title: 'Browse club resources', text: 'Handy documents and links from the club.', href: `${base}/resources` }] : []),
    { title: 'Finish your profile', text: 'Add a photo and a short bio so people know who you are.', href: `${base}/profile` },
  ]

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth aria-labelledby="new-member-welcome-title">
      <DialogContent sx={{ pt: 5, px: { xs: 3, sm: 6 }, pb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <PeopleIllustration width={220} />
        </Box>
        <Typography
          id="new-member-welcome-title"
          component="h2"
          sx={{ fontFamily: 'var(--font-lora), Georgia, serif', fontWeight: 700, fontSize: 24, textAlign: 'center', mb: 0.5 }}
        >
          Welcome to {clubName}, {firstName}!
        </Typography>
        <Typography sx={{ fontSize: 16, color: 'text.secondary', textAlign: 'center', mb: 3 }}>
          Glad you are here. A few good places to start:
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {steps.map(s => (
            <Box
              key={s.href}
              component="a"
              href={s.href}
              onClick={close}
              sx={{
                display: 'block', p: 1.5, borderRadius: 2, textDecoration: 'none', color: 'inherit',
                border: '1px solid', borderColor: 'divider',
                '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
              }}
            >
              <Typography sx={{ fontSize: 15, fontWeight: 600, color: 'primary.main' }}>{s.title}</Typography>
              <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>{s.text}</Typography>
            </Box>
          ))}
        </Box>
        <Typography sx={{ fontSize: 14, color: 'text.secondary', mt: 2.5, textAlign: 'center' }}>
          You can find all of these any time in the menu at the top of the page.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', px: 3, pb: 4, pt: 2 }}>
        <Button variant="contained" size="large" onClick={close}>Got it!</Button>
      </DialogActions>
    </Dialog>
  )
}
