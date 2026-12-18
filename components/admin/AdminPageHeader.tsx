import { Box } from '@mui/material'

/**
 * Standard admin page header. Title + optional subtext on the left,
 * optional primary action (e.g. a "+ Add item" button) on the right.
 */
export default function AdminPageHeader({
  title,
  subtitle,
  action,
  mb = 3,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  action?: React.ReactNode
  mb?: number
}) {
  return (
    <Box sx={{ mb, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
      <Box sx={{ minWidth: 0 }}>
        <h1 className="text-[22px] font-bold tracking-[-0.015em] text-content-primary">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-content-secondary">{subtitle}</p>}
      </Box>
      {action && <Box sx={{ flexShrink: 0, display: 'flex', gap: 1.5, alignItems: 'center' }}>{action}</Box>}
    </Box>
  )
}
