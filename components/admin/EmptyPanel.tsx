'use client'

import { Paper, Typography } from '@mui/material'

/**
 * Standard admin empty state: open outlined panel, icon, headline, one line of
 * help text and the primary "+ Add" button centered. Once items exist, the
 * page should show the same button top-right via AdminPageHeader instead.
 */
export default function EmptyPanel({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode
  title: string
  body?: string
  action?: React.ReactNode
}) {
  return (
    <Paper variant="outlined" sx={{ py: 10, px: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1.5 }}>
      {icon}
      <Typography sx={{ fontSize: 15, fontWeight: 600, color: 'text.primary' }}>{title}</Typography>
      {body && <Typography sx={{ fontSize: 13, color: 'text.secondary', maxWidth: 420 }}>{body}</Typography>}
      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </Paper>
  )
}

/** Shared icon styling for empty-state icons. */
export const EMPTY_ICON_SX = { fontSize: 40, color: 'text.disabled' } as const
