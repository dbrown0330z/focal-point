'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { BrandLockup } from '@/components/brand/BrandLockup'
import { dismissAdminWelcome } from '@/app/[clubSlug]/(admin)/admin/welcome-actions'

const SETUP_ITEMS = ['Club basics', 'Competition defaults', 'Dues & Payment', 'Homepage']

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
      <DialogTitle id="admin-welcome-title" sx={{ fontWeight: 700, fontSize: 22, pb: 0.5 }}>
        Welcome, {name}!
      </DialogTitle>
      <DialogContent sx={{ pt: 1 }}>
        <Typography sx={{ fontSize: 15, color: 'text.secondary', mb: 2 }}>
          Let&apos;s get {clubName} set up. The chips at the top of each page will keep guiding you through configuration.
        </Typography>

        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          You&apos;re in the <strong>admin area</strong> of your site. Only you, and anyone else you designate as an admin, can see it.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          To see what your members will see, click <strong>Go to Member Portal</strong> at any time.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1 }}>
          Members won&apos;t see the member site until you click <strong>Activate member site</strong> at the top of the admin area. Before you do, it&apos;s good to get a few things squared away:
        </Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 3, fontSize: 15 }}>
          {SETUP_ITEMS.map(item => <li key={item}>{item}</li>)}
        </Box>
        <Typography sx={{ fontSize: 15 }}>
          If you&apos;re moving from a different application, export your member list and import it here. Then follow the instructions to send an invite to everyone.
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <BrandLockup style="mono" height={32} />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="contained" onClick={close}>Got it</Button>
      </DialogActions>
    </Dialog>
  )
}
