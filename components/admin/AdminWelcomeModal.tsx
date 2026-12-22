'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { Box, Button, Dialog, Divider, DialogActions, DialogContent, Typography } from '@mui/material'
import { dismissAdminWelcome } from '@/app/[clubSlug]/(admin)/admin/welcome-actions'

const SETUP_ITEMS = ['Club basics', 'Competition defaults', 'Dues & Payment', 'Homepage', 'About our club page']

// Same outline cog used for "Club Basics" in the admin nav (24x24, 2px round stroke).
const COG_OUTER = 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z'
const COG_HUB = 'M15 12a3 3 0 11-6 0 3 3 0 016 0z'

function Cog({ size, color, sx }: { size: number; color: string; sx?: object }) {
  return (
    <Box component="svg" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} sx={{ position: 'absolute', ...sx }}>
      <path d={COG_OUTER} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={COG_HUB} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Box>
  )
}

/** A trio of gears in the admin nav icon style, meshing together. */
function ConfigureIllustration() {
  return (
    <Box aria-hidden sx={{ position: 'relative', width: 150, height: 96, mx: 'auto', mb: 2.5 }}>
      <Cog size={64} color="#1A6FC4" sx={{ left: 44, top: 20 }} />
      <Cog size={42} color="#4A6880" sx={{ left: 14, top: 4 }} />
      <Cog size={34} color="#1A6FC4" sx={{ left: 100, top: 2 }} />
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
      <DialogContent sx={{ pt: 6, px: { xs: 4, sm: 7 }, pb: 2 }}>
        <ConfigureIllustration />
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
