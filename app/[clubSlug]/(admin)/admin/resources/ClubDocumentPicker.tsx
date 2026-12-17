'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  InputAdornment, TextField, Typography,
} from '@mui/material'
import { Folder, InsertDriveFile, Search } from '@mui/icons-material'
import { listDocumentData, type ClubDocument, type DocFolder } from '../club-documents/actions'

/** Dialog for choosing a file from Club Documents. Browses folders; searching looks everywhere. */
export default function ClubDocumentPicker({ open, onClose, onPick, filter }: {
  open: boolean
  onClose: () => void
  onPick: (doc: ClubDocument) => void
  filter?: (doc: ClubDocument) => boolean
}) {
  const [data, setData] = useState<{ folders: DocFolder[]; documents: ClubDocument[] } | null>(null)
  const [folderId, setFolderId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) return
    listDocumentData().then(setData).catch(() => setData({ folders: [], documents: [] }))
  }, [open])

  const q = query.trim().toLowerCase()
  const folders = useMemo(() => !data ? [] : q ? [] : data.folders.filter(f => f.parent_id === folderId), [data, folderId, q])
  const docs = useMemo(() => {
    if (!data) return []
    const all = filter ? data.documents.filter(filter) : data.documents
    return q ? all.filter(d => `${d.title} ${d.file_name}`.toLowerCase().includes(q)) : all.filter(d => d.folder_id === folderId)
  }, [data, folderId, q, filter])
  const current = data?.folders.find(f => f.id === folderId)

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" slotProps={{ transition: { onExited: () => { setQuery(''); setFolderId(null) } } }}>
      <DialogTitle>Choose from Club Documents</DialogTitle>
      <DialogContent sx={{ pt: '8px !important' }}>
        <TextField
          fullWidth size="small" placeholder="Search all documents" value={query} onChange={e => setQuery(e.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }}
          sx={{ mb: 1.5 }}
        />
        {!data ? <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress size={24} /></Box> : (
          <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, maxHeight: 360, overflowY: 'auto' }}>
            {current && !q && (
              <Box onClick={() => setFolderId(current.parent_id)} sx={{ px: 1.5, minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer', borderBottom: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>← Back from {current.name}</Typography>
              </Box>
            )}
            {folders.map(f => (
              <Box key={f.id} onClick={() => setFolderId(f.id)} sx={{ px: 1.5, minHeight: 44, display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', borderBottom: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                <Folder sx={{ color: 'text.secondary' }} /><Typography sx={{ fontSize: 14, fontWeight: 500 }}>{f.name}</Typography>
              </Box>
            ))}
            {docs.map(d => (
              <Box key={d.id} onClick={() => onPick(d)} sx={{ px: 1.5, minHeight: 44, display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', borderBottom: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: 'action.hover' } }}>
                <InsertDriveFile sx={{ color: 'text.secondary' }} />
                <Typography noWrap sx={{ fontSize: 14 }}>{d.title}</Typography>
              </Box>
            ))}
            {folders.length === 0 && docs.length === 0 && (
              <Typography sx={{ p: 3, textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>
                {q ? 'Nothing matches your search.' : 'Nothing here yet. Upload files in Club Documents first.'}
              </Typography>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" color="secondary" onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  )
}
