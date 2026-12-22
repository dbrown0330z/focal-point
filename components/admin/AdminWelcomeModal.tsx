'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, Divider, DialogActions, DialogContent, Typography } from '@mui/material'
import CameraIllustration from '@/components/illustrations/CameraIllustration'
import { dismissAdminWelcome } from '@/app/[clubSlug]/(admin)/admin/welcome-actions'

const SETUP_ITEMS = ['Club basics', 'Competition defaults', 'Dues & Payment', 'Homepage', 'About our club page']

export default function AdminWelcomeModal({ name, clubName, autoOpen }: { name: string; clubName: string; autoOpen: boolean }) {
  // ?welcome=1 replays the modal on demand (admins only; this page is admin-only)
  const forced = useSearchParams().get('welcome') === '1'
  const [open, setOpen] = useState(autoOpen || forced)
  const [, startTransition] = useTransition()

  function close() {
    setOpen(false)
    startTransition(() => { void dismissAdminWelcome() })
  }

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth aria-labelledby="admin-welcome-title">
      <DialogContent sx={{ pt: 6, px: { xs: 4, sm: 7 }, pb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
          <CameraIllustration width={200} />
        </Box>
        <Typography id="admin-welcome-title" component="h2" sx={{ fontWeight: 700, fontSize: 26, textAlign: 'center', mb: 1 }}>
          Welcome, {name}! We&apos;re glad you&apos;re here.
        </Typography>
        <Typography sx={{ fontSize: 17, fontWeight: 600, color: 'primary.main', textAlign: 'center', mb: 3 }}>
          You&apos;re in the admin area for {clubName}.
        </Typography>

        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          Only you (and anyone else you designate as an admin) have access. Stay here to configure your entire club.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          To see what your members will see, click <strong>Go to Member Portal</strong>{' '}at any time.
        </Typography>
        <Divider sx={{ my: 2 }} />
        <Typography sx={{ fontSize: 15, mb: 1 }}>
          Members won&apos;t see the member portal until you click <strong>Activate member portal</strong>{' '}at the top of the admin area. Before you do, it&apos;s a good idea to get a few things squared away:
        </Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 5, fontSize: 15, listStyleType: 'disc', '& li': { display: 'list-item', mb: 0.25 } }}>
          {SETUP_ITEMS.map(item => <li key={item}>{item}</li>)}
        </Box>
        <Typography sx={{ fontSize: 15 }}>
          The chips at the top of each page will also help guide you to other things you may want to set up.
        </Typography>
        <Divider sx={{ my: 2 }} />
        <Typography sx={{ fontSize: 15 }}>
          Moving from a different application? Export your member list there, and import it here. Once you activate the member portal, you&apos;ll be able to send out invites and start welcoming your members in. Even after you activate, you&apos;ll need to share the link to your site with your club members before they know about it.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', px: 3, pb: 4 }}>
        <Button variant="contained" size="large" onClick={close}>Set up my club!</Button>
      </DialogActions>
    </Dialog>
  )
}
