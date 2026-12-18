'use client'

import AdminPageHeader from '@/components/admin/AdminPageHeader'
import EmptyPanel, { EMPTY_ICON_SX } from '@/components/admin/EmptyPanel'
import { useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import EmailIcon     from '@mui/icons-material/Email'
import EditNoteIcon  from '@mui/icons-material/EditNote'
import ComposeClient from './compose/ComposeClient'

const COL_HEAD = {
  fontSize: 11, fontWeight: 600, color: 'text.secondary',
  textTransform: 'uppercase' as const, letterSpacing: '0.05em',
  py: 1.25, px: 2, borderBottom: '1px solid', borderColor: 'divider',
  bgcolor: 'background.default', fontFamily: 'inherit',
}

const COL_CELL = {
  fontSize: 14, py: 1.25, px: 2,
  borderBottom: '1px solid', borderColor: 'divider',
  fontFamily: 'inherit',
}

type SentMessage = {
  id: string
  subject: string
  sent_to: string
  sent_at: string
  sent_by: string | null
}

type Member = {
  id: string
  display_name: string
  first_name: string | null
  last_name: string | null
  membership_status: string | null
}

export default function CommunicationClient({
  messages,
  members,
  fromAddress,
  clubName,
  clubSlug,
}: {
  messages: SentMessage[]
  members: Member[]
  fromAddress: string
  clubName: string
  clubSlug: string
}) {
  const [composeOpen, setComposeOpen] = useState(false)

  return (
    <Box>
      {/* Page header */}
      <AdminPageHeader
        title="Communication"
        subtitle="Send emails to members and view message history."
        action={messages.length > 0 ? <Button variant="contained" onClick={() => setComposeOpen(true)}>+ Create email</Button> : undefined}
      />

      {/* Sent messages */}
      {messages.length === 0 ? (
        <EmptyPanel
          icon={<EmailIcon sx={EMPTY_ICON_SX} />}
          title="No messages sent yet"
          body="Emails sent to members will appear here."
          action={<Button variant="contained" onClick={() => setComposeOpen(true)}>+ Create email</Button>}
        />
      ) : (
        <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {['Subject', 'Sent To', 'Date Sent', 'Sent By'].map(h => (
                  <TableCell key={h} sx={COL_HEAD}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {messages.map(msg => (
                <TableRow key={msg.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  <TableCell sx={{ ...COL_CELL, fontWeight: 500, color: 'text.primary' }}>
                    {msg.subject}
                  </TableCell>
                  <TableCell sx={{ ...COL_CELL, color: 'text.secondary' }}>
                    {msg.sent_to}
                  </TableCell>
                  <TableCell sx={{ ...COL_CELL, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                    {new Date(msg.sent_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                  </TableCell>
                  <TableCell sx={{ ...COL_CELL, color: 'text.secondary' }}>
                    {msg.sent_by}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      {/* Compose modal */}
      <Dialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        maxWidth="lg"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              height: '90vh',
              display: 'flex',
              flexDirection: 'column',
              m: 2,
              maxHeight: 'calc(100vh - 32px)',
            },
          },
        }}
      >
        <ComposeClient
          members={members}
          fromAddress={fromAddress}
          clubName={clubName}
          onClose={() => setComposeOpen(false)}
        />
      </Dialog>
    </Box>
  )
}
