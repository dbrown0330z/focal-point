'use client'

import { useRef, useState } from 'react'
import { Box, Typography } from '@mui/material'
import UploadFile from '@mui/icons-material/UploadFile'

/** Standard admin drag-and-drop file area (same design as Resources). */
export default function FileDropzone({
  onFiles,
  multiple = false,
  accept,
  hint,
  disabled,
  error,
  children,
}: {
  onFiles: (files: File[]) => void
  multiple?: boolean
  accept?: string
  hint?: string
  disabled?: boolean
  error?: boolean
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <Box
      role="button" tabIndex={0}
      onClick={() => !disabled && ref.current?.click()}
      onKeyDown={e => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) ref.current?.click() }}
      onDragOver={e => { e.preventDefault(); if (!disabled) setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        e.preventDefault(); setOver(false)
        if (disabled) return
        const files = Array.from(e.dataTransfer.files)
        if (files.length) onFiles(multiple ? files : files.slice(0, 1))
      }}
      sx={{
        border: '1.5px dashed', borderColor: error ? 'error.main' : over ? 'primary.main' : 'divider',
        bgcolor: over ? 'action.hover' : 'transparent',
        borderRadius: 2, py: 4, px: 2, textAlign: 'center', cursor: disabled ? 'default' : 'pointer',
        '&:hover, &:focus-visible': disabled ? undefined : { borderColor: 'primary.main', bgcolor: 'action.hover', outline: 'none' },
      }}
    >
      <input
        ref={ref} type="file" hidden multiple={multiple} accept={accept}
        onChange={e => {
          const files = Array.from(e.target.files ?? [])
          if (files.length) onFiles(files)
          e.target.value = ''
        }}
      />
      {children ?? (
        <>
          <UploadFile sx={{ fontSize: 30, color: 'text.secondary', mb: 0.5 }} />
          <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
            {multiple ? 'Drop files here or click to browse' : 'Drop a file here or click to browse'}
          </Typography>
          {hint && <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>{hint}</Typography>}
        </>
      )}
    </Box>
  )
}
