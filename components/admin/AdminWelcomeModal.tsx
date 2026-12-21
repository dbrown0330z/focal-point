'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from '@mui/material'
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded'
import BuildRoundedIcon from '@mui/icons-material/BuildRounded'
import { dismissAdminWelcome } from '@/app/[clubSlug]/(admin)/admin/welcome-actions'

const SETUP_ITEMS = ['Club basics', 'Competition defaults', 'Dues & Payment', 'Homepage']

/** Small "configure" illustration: a gear with a wrench on a soft blue disc. */
function ConfigureIllustration() {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative', width: 88, height: 88, mx: 'auto', mb: 2, borderRadius: '50%',
        bgcolor: 'rgba(26,111,196,0.10)', color: 'primary.main',
      }}
    >
      <SettingsRoundedIcon sx={{ position: 'absolute', top: 14, left: 12, fontSize: 56 }} />
      <BuildRoundedIcon sx={{ position: 'absolute', bottom: 12, right: 12, fontSize: 32, color: 'secondary.main', transform: 'scaleX(-1)' }} />
    </Box>
  )
}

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
      <DialogContent sx={{ pt: 4, px: { xs: 3, sm: 5 } }}>
        <ConfigureIllustration />
        <Typography id="admin-welcome-title" component="h2" sx={{ fontWeight: 700, fontSize: 26, textAlign: 'center', mb: 1 }}>
          Welcome, {name}! We&apos;re so glad you&apos;re here.
        </Typography>
        <Typography sx={{ fontSize: 16, color: 'text.secondary', textAlign: 'center', mb: 3 }}>
          It&apos;s great to have {clubName} giving Focal Point a try. The chips at the top of each page will keep guiding you through setup.
        </Typography>

        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          You&apos;re in the <strong>admin area</strong> of your site, which only you and anyone else you designate as an admin can see.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1.5 }}>
          To see what your members will see, click <strong>Go to Member Portal</strong> at any time.
        </Typography>
        <Typography sx={{ fontSize: 15, mb: 1 }}>
          Members won&apos;t see the member site until you click <strong>Activate member site</strong> at the top of the admin area. Before you do, it&apos;s a good idea to get a few things squared away:
        </Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 3, fontSize: 15, listStyleType: 'disc', '& li': { display: 'list-item', mb: 0.25 } }}>
          {SETUP_ITEMS.map(item => <li key={item}>{item}</li>)}
        </Box>
        <Typography sx={{ fontSize: 15 }}>
          Moving from a different application? Export your member list and import it here. Once you activate the member portal, you&apos;ll be able to send out invites and start welcoming your members in.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', px: 3, pb: 3 }}>
        <Button variant="contained" size="large" onClick={close}>Set up my club!</Button>
      </DialogActions>
    </Dialog>
  )
}
