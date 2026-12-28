'use client'

import { Chip } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'

/**
 * The one selectable chip used app-wide (categories, interests, brands and so on).
 * Selected = blue outline + light blue fill + check mark. Not selected = plain outline, no check.
 * The check's space is always reserved, and the border and font weight never change, so chips don't shift when toggled.
 * (Grey reads as "disabled", so grey is never used for "selected".)
 */
export default function ToggleChip({ label, selected, onClick, disabled, dark = false, size = 'medium' }: {
  label: React.ReactNode
  selected: boolean
  onClick: () => void
  disabled?: boolean
  /** For chips on a dark surface (e.g. the template wizard). */
  dark?: boolean
  size?: 'small' | 'medium'
}) {
  const accent = dark ? '#6EA8D8' : '#1A6FC4'
  return (
    <Chip
      label={label}
      onClick={onClick}
      disabled={disabled}
      role="checkbox"
      aria-checked={selected}
      icon={<CheckIcon sx={{ fontSize: '16px !important', ml: '8px', mr: '-2px', color: `${accent} !important`, visibility: selected ? 'visible' : 'hidden' }} />}
      sx={{
        height: size === 'small' ? 28 : 32,
        fontSize: 14, fontWeight: 500, fontFamily: 'inherit', borderRadius: '8px', textTransform: 'none', letterSpacing: 0,
        border: '1.5px solid',
        borderColor: selected ? accent : (dark ? 'rgba(255,255,255,.28)' : '#B0BACA'),
        bgcolor: selected ? (dark ? 'rgba(110,168,216,.16)' : 'rgba(26,111,196,0.10)') : 'transparent',
        color: selected ? accent : (dark ? 'rgba(255,255,255,.78)' : 'text.secondary'),
        '&:hover': { bgcolor: selected ? (dark ? 'rgba(110,168,216,.24)' : 'rgba(26,111,196,0.16)') : (dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.04)') },
        '& .MuiChip-label': { pl: '8px', pr: '12px', textTransform: 'none', letterSpacing: 0, fontSize: 14 },
      }}
    />
  )
}
