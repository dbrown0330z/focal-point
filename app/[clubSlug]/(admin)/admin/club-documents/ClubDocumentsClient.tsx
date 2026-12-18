'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import {
  Alert, Box, Breadcrumbs, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, IconButton, InputAdornment, InputLabel, Link as MuiLink, Menu, MenuItem, Select,
  TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material'
import {
  Description, Folder, FolderOpen, GridView, ImageOutlined, InsertDriveFile, MoreVert,
  PictureAsPdf, Search, TableChart, Slideshow, ViewList, Movie, Article,
} from '@mui/icons-material'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import EmptyPanel, { EMPTY_ICON_SX } from '@/components/admin/EmptyPanel'
import FileDropzone from '@/components/admin/FileDropzone'
import { createClient } from '@/lib/supabase/client'
import { fileKind, toThumbBlob, renderPdfThumb } from '../resources/ResourceFormClient'
import {
  listDocumentData, getDocUploadUrl, getDocFileUrl, createDocument, updateDocument, deleteDocument,
  createFolder, renameFolder, moveFolder, deleteFolder, type DocFolder, type ClubDocument,
} from './actions'

const MAX_BYTES = 50 * 1024 * 1024
type View = 'grid' | 'list'
type Sort = 'name' | 'newest' | 'oldest' | 'size' | 'type'

function fmtSize(n: number | null) {
  if (!n) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1048576) return `${Math.round(n / 1024)} KB`
  return `${(n / 1048576).toFixed(1)} MB`
}
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
const ext = (name: string) => (name.split('.').pop() ?? '').toLowerCase()

function KindIcon({ doc, size = 28 }: { doc: ClubDocument; size?: number }) {
  const k = fileKind(doc.file_mime ?? '', doc.file_name)
  const sx = { fontSize: size, color: 'text.secondary' }
  if (k === 'pdf') return <PictureAsPdf sx={sx} />
  if (k === 'word') return <Description sx={sx} />
  if (k === 'excel') return <TableChart sx={sx} />
  if (k === 'powerpoint') return <Slideshow sx={sx} />
  if (k === 'image') return <ImageOutlined sx={sx} />
  if ((doc.file_mime ?? '').startsWith('video/')) return <Movie sx={sx} />
  if ((doc.file_mime ?? '').startsWith('text/')) return <Article sx={sx} />
  return <InsertDriveFile sx={sx} />
}

export default function ClubDocumentsClient({ initialFolders, initialDocuments, setupNeeded }: {
  initialFolders: DocFolder[]; initialDocuments: ClubDocument[]; setupNeeded: boolean
}) {
  const [folders, setFolders]     = useState(initialFolders)
  const [documents, setDocuments] = useState(initialDocuments)
  const [folderId, setFolderId]   = useState<string | null>(null)
  const [view, setView]           = useState<View>('grid')
  const [sort, setSort]           = useState<Sort>('name')
  const [query, setQuery]         = useState('')
  const [urls, setUrls]           = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState<string | null>(null)
  const [error, setError]         = useState<string | null>(null)
  const [menu, setMenu]           = useState<{ el: HTMLElement; kind: 'folder' | 'doc'; id: string } | null>(null)
  const [dialog, setDialog]       = useState<
    | { type: 'newFolder' } | { type: 'renameFolder'; folder: DocFolder } | { type: 'editDoc'; doc: ClubDocument }
    | { type: 'move'; kind: 'folder' | 'doc'; id: string } | { type: 'delete'; kind: 'folder' | 'doc'; id: string }
    | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    const d = await listDocumentData()
    setFolders(d.folders); setDocuments(d.documents)
  }, [])

  const byId = useMemo(() => new Map(folders.map(f => [f.id, f])), [folders])
  const crumbs = useMemo(() => {
    const out: DocFolder[] = []
    for (let cur = folderId ? byId.get(folderId) : undefined; cur; cur = cur.parent_id ? byId.get(cur.parent_id) : undefined) out.unshift(cur)
    return out
  }, [folderId, byId])
  const pathOf = useCallback((id: string | null) => {
    const parts: string[] = []
    for (let cur = id ? byId.get(id) : undefined; cur; cur = cur.parent_id ? byId.get(cur.parent_id) : undefined) parts.unshift(cur.name)
    return ['All documents', ...parts].join(' / ')
  }, [byId])

  const searching = query.trim().length > 0
  const q = query.trim().toLowerCase()
  const visibleFolders = useMemo(() => {
    const list = searching ? folders.filter(f => f.name.toLowerCase().includes(q)) : folders.filter(f => f.parent_id === folderId)
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }, [folders, folderId, searching, q])
  const visibleDocs = useMemo(() => {
    const list = searching
      ? documents.filter(d => `${d.title} ${d.file_name} ${d.description ?? ''}`.toLowerCase().includes(q))
      : documents.filter(d => d.folder_id === folderId)
    const s = [...list]
    if (sort === 'name') s.sort((a, b) => a.title.localeCompare(b.title))
    if (sort === 'newest') s.sort((a, b) => b.created_at.localeCompare(a.created_at))
    if (sort === 'oldest') s.sort((a, b) => a.created_at.localeCompare(b.created_at))
    if (sort === 'size') s.sort((a, b) => (b.file_size ?? 0) - (a.file_size ?? 0))
    if (sort === 'type') s.sort((a, b) => ext(a.file_name).localeCompare(ext(b.file_name)) || a.title.localeCompare(b.title))
    return s
  }, [documents, folderId, searching, q, sort])

  // Signed thumbnail URLs for what's on screen
  useEffect(() => {
    const paths = visibleDocs
      .map(d => d.thumbnail_path ?? (fileKind(d.file_mime ?? '', d.file_name) === 'image' ? d.file_path : null))
      .filter((p): p is string => !!p && !urls[p])
    if (paths.length === 0) return
    let cancelled = false
    getDocFileUrl(paths).then(m => { if (!cancelled) setUrls(u => ({ ...u, ...m })) })
    return () => { cancelled = true }
  }, [visibleDocs, urls])

  async function uploadFiles(files: File[]) {
    setError(null)
    const supabase = createClient()
    const failed: string[] = []
    for (const file of files) {
      if (file.size > MAX_BYTES) { failed.push(`${file.name} is over 50 MB`); continue }
      setUploading(file.name)
      const { path, token, error: e1 } = await getDocUploadUrl(file.name)
      if (e1 || !path) { failed.push(`${file.name}: ${e1}`); continue }
      const { error: e2 } = await supabase.storage.from('resources').uploadToSignedUrl(path, token, file)
      if (e2) { failed.push(`${file.name}: ${e2.message}`); continue }
      let thumbnailPath: string | null = null
      const kind = fileKind(file.type, file.name)
      try {
        const src = kind === 'image' ? URL.createObjectURL(file) : kind === 'pdf' ? await renderPdfThumb(file) : null
        const blob = src ? await toThumbBlob(src) : null
        if (src && kind === 'image') URL.revokeObjectURL(src)
        if (blob) {
          const up = await getDocUploadUrl(`${file.name}.thumb.jpg`)
          if (up.path) {
            const { error: te } = await supabase.storage.from('resources').uploadToSignedUrl(up.path, up.token, blob, { contentType: 'image/jpeg' })
            if (!te) thumbnailPath = up.path
          }
        }
      } catch { /* thumbnail is optional */ }
      const { error: e3 } = await createDocument({
        folderId, title: file.name.replace(/\.[^.]+$/, ''), filePath: path, fileName: file.name,
        fileMime: file.type || null, fileSize: file.size, thumbnailPath,
      })
      if (e3) failed.push(`${file.name}: ${e3}`)
    }
    setUploading(null)
    await refresh()
    if (failed.length) setError(`Some files could not be uploaded: ${failed.join('; ')}`)
  }

  async function openDoc(doc: ClubDocument, download = false) {
    const m = await getDocFileUrl([doc.file_path], download ? doc.file_name : undefined)
    const url = m[doc.file_path]
    if (url) window.open(url, '_blank', 'noopener')
    else setError('Could not open that file.')
  }

  const menuDoc = menu?.kind === 'doc' ? documents.find(d => d.id === menu.id) : undefined
  const menuFolder = menu?.kind === 'folder' ? byId.get(menu.id) : undefined
  const isEmpty = visibleFolders.length === 0 && visibleDocs.length === 0
  const totalEmpty = documents.length === 0 && folders.length === 0 && !uploading

  if (setupNeeded) {
    return <Box sx={{ p: 4 }}><Alert severity="info">Club Documents will be available once the latest database update has been applied.</Alert></Box>
  }

  return (
    <Box>
      <AdminPageHeader
        title="Club Documents"
        subtitle="Store logos, club history, forms and anything else the club needs in one place."
        action={totalEmpty ? undefined : (
          <>
            <Button variant="outlined" color="secondary" onClick={() => setDialog({ type: 'newFolder' })}>+ New folder</Button>
            <Button variant="contained" onClick={() => fileRef.current?.click()} disabled={!!uploading}>+ Add files</Button>
          </>
        )}
      />
      <input ref={fileRef} type="file" multiple hidden onChange={e => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) uploadFiles(f) }} />

      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}

      {!totalEmpty && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', mb: 2 }}>
        <TextField
          size="small" placeholder="Search all documents" value={query} onChange={e => setQuery(e.target.value)}
          sx={{ flex: 1, minWidth: 180, maxWidth: 320 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }}
        />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Sort by</InputLabel>
          <Select value={sort} label="Sort by" onChange={e => setSort(e.target.value as Sort)}>
            <MenuItem value="name">Name</MenuItem>
            <MenuItem value="newest">Newest</MenuItem>
            <MenuItem value="oldest">Oldest</MenuItem>
            <MenuItem value="size">Size</MenuItem>
            <MenuItem value="type">File type</MenuItem>
          </Select>
        </FormControl>
        <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, v: View | null) => v && setView(v)} aria-label="View">
          <ToggleButton value="grid" aria-label="Grid view"><GridView fontSize="small" /></ToggleButton>
          <ToggleButton value="list" aria-label="List view"><ViewList fontSize="small" /></ToggleButton>
        </ToggleButtonGroup>
      </Box>}

      {uploading && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <CircularProgress size={16} /><Typography sx={{ fontSize: 13 }}>Uploading {uploading}…</Typography>
        </Box>
      )}

      {!totalEmpty && <Breadcrumbs sx={{ mb: 2, fontSize: 14 }}>
        {searching
          ? <Typography sx={{ fontSize: 14 }}>Search results</Typography>
          : [
            <MuiLink key="root" component="button" underline="hover" color={folderId ? 'inherit' : 'text.primary'} onClick={() => setFolderId(null)} sx={{ fontSize: 14 }}>All documents</MuiLink>,
            ...crumbs.map((c, i) => i === crumbs.length - 1
              ? <Typography key={c.id} sx={{ fontSize: 14, fontWeight: 600 }}>{c.name}</Typography>
              : <MuiLink key={c.id} component="button" underline="hover" color="inherit" onClick={() => setFolderId(c.id)} sx={{ fontSize: 14 }}>{c.name}</MuiLink>),
          ]}
      </Breadcrumbs>}

      {totalEmpty ? (
        <>
          <EmptyPanel
            icon={<FolderOpen sx={EMPTY_ICON_SX} />}
            title="No documents yet"
            body="Upload logos, forms, club history and anything else the club needs."
            action={
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <Button variant="contained" onClick={() => fileRef.current?.click()}>+ Add files</Button>
                <Button variant="outlined" color="secondary" onClick={() => setDialog({ type: 'newFolder' })}>+ New folder</Button>
              </Box>
            }
          />
        </>
      ) : (
        <Box sx={{ mb: 2 }}>
          <FileDropzone multiple disabled={!!uploading} onFiles={uploadFiles} hint="Any file type except executables · up to 50 MB each" />
          {isEmpty && (
            <Typography sx={{ mt: 1.5, fontSize: 13, color: 'text.secondary', textAlign: 'center' }}>
              {searching ? 'Nothing matches your search.' : 'This folder is empty.'}
            </Typography>
          )}
        </Box>
      )}

      {view === 'grid' ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 2 }}>
          {visibleFolders.map(f => (
            <Box key={f.id} onClick={() => { setQuery(''); setFolderId(f.id) }}
              sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper', p: 1.5, display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', '&:hover': { borderColor: 'primary.main' } }}>
              <Folder sx={{ color: 'text.secondary' }} />
              <Typography noWrap sx={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{f.name}</Typography>
              <IconButton size="small" aria-label="Folder actions" onClick={e => { e.stopPropagation(); setMenu({ el: e.currentTarget, kind: 'folder', id: f.id }) }}><MoreVert fontSize="small" /></IconButton>
            </Box>
          ))}
          {visibleDocs.map(d => {
            const thumb = urls[d.thumbnail_path ?? (fileKind(d.file_mime ?? '', d.file_name) === 'image' ? d.file_path : '')]
            return (
              <Box key={d.id} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper', overflow: 'hidden', cursor: 'pointer', '&:hover': { borderColor: 'primary.main' } }} onClick={() => openDoc(d)}>
                <Box sx={{ height: 110, bgcolor: 'background.default', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {thumb
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <KindIcon doc={d} size={40} />}
                </Box>
                <Box sx={{ p: 1.25, display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }} title={d.title}>{d.title}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{ext(d.file_name).toUpperCase()} · {fmtSize(d.file_size)}</Typography>
                    {searching && <Typography noWrap sx={{ fontSize: 11, color: 'text.secondary' }}>{pathOf(d.folder_id)}</Typography>}
                  </Box>
                  <IconButton size="small" aria-label="Document actions" onClick={e => { e.stopPropagation(); setMenu({ el: e.currentTarget, kind: 'doc', id: d.id }) }}><MoreVert fontSize="small" /></IconButton>
                </Box>
              </Box>
            )
          })}
        </Box>
      ) : (
        <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper', overflow: 'hidden' }}>
          {visibleFolders.map(f => (
            <Box key={f.id} onClick={() => { setQuery(''); setFolderId(f.id) }}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, minHeight: 44, borderBottom: '1px solid', borderColor: 'divider', cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
              <Folder sx={{ color: 'text.secondary' }} />
              <Typography sx={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{f.name}</Typography>
              <IconButton size="small" aria-label="Folder actions" onClick={e => { e.stopPropagation(); setMenu({ el: e.currentTarget, kind: 'folder', id: f.id }) }}><MoreVert fontSize="small" /></IconButton>
            </Box>
          ))}
          {visibleDocs.map(d => (
            <Box key={d.id} onClick={() => openDoc(d)}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, minHeight: 44, borderBottom: '1px solid', borderColor: 'divider', cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
              <KindIcon doc={d} size={22} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>{d.title}</Typography>
                {searching && <Typography noWrap sx={{ fontSize: 11, color: 'text.secondary' }}>{pathOf(d.folder_id)}</Typography>}
              </Box>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', width: 56 }}>{ext(d.file_name).toUpperCase()}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', width: 70, textAlign: 'right' }}>{fmtSize(d.file_size)}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', width: 100, display: { xs: 'none', sm: 'block' } }}>{fmtDate(d.created_at)}</Typography>
              <IconButton size="small" aria-label="Document actions" onClick={e => { e.stopPropagation(); setMenu({ el: e.currentTarget, kind: 'doc', id: d.id }) }}><MoreVert fontSize="small" /></IconButton>
            </Box>
          ))}
        </Box>
      )}

      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        {menuDoc && [
          <MenuItem key="o" onClick={() => { openDoc(menuDoc); setMenu(null) }}>Open</MenuItem>,
          <MenuItem key="d" onClick={() => { openDoc(menuDoc, true); setMenu(null) }}>Download</MenuItem>,
          <MenuItem key="e" onClick={() => { setDialog({ type: 'editDoc', doc: menuDoc }); setMenu(null) }}>Rename / edit details</MenuItem>,
          <MenuItem key="m" onClick={() => { setDialog({ type: 'move', kind: 'doc', id: menuDoc.id }); setMenu(null) }}>Move to folder</MenuItem>,
          <MenuItem key="x" sx={{ color: 'error.main' }} onClick={() => { setDialog({ type: 'delete', kind: 'doc', id: menuDoc.id }); setMenu(null) }}>Delete</MenuItem>,
        ]}
        {menuFolder && [
          <MenuItem key="r" onClick={() => { setDialog({ type: 'renameFolder', folder: menuFolder }); setMenu(null) }}>Rename</MenuItem>,
          <MenuItem key="m" onClick={() => { setDialog({ type: 'move', kind: 'folder', id: menuFolder.id }); setMenu(null) }}>Move</MenuItem>,
          <MenuItem key="x" sx={{ color: 'error.main' }} onClick={() => { setDialog({ type: 'delete', kind: 'folder', id: menuFolder.id }); setMenu(null) }}>Delete</MenuItem>,
        ]}
      </Menu>

      <ActionDialogs
        key={dialog ? `${dialog.type}-${'id' in dialog ? dialog.id : 'folder' in dialog ? dialog.folder.id : 'doc' in dialog ? dialog.doc.id : 'new'}` : 'none'}
        dialog={dialog} onClose={() => setDialog(null)} folders={folders} folderId={folderId} documents={documents}
        pathOf={pathOf} onDone={async () => { setDialog(null); await refresh() }} onError={setError}
      />
    </Box>
  )
}

function ActionDialogs({ dialog, onClose, folders, folderId, documents, pathOf, onDone, onError }: {
  dialog:
    | { type: 'newFolder' } | { type: 'renameFolder'; folder: DocFolder } | { type: 'editDoc'; doc: ClubDocument }
    | { type: 'move'; kind: 'folder' | 'doc'; id: string } | { type: 'delete'; kind: 'folder' | 'doc'; id: string } | null
  onClose: () => void; folders: DocFolder[]; folderId: string | null; documents: ClubDocument[]
  pathOf: (id: string | null) => string; onDone: () => void; onError: (m: string) => void
}) {
  const [text, setText] = useState(() =>
    dialog?.type === 'renameFolder' ? dialog.folder.name : dialog?.type === 'editDoc' ? dialog.doc.title : '')
  const [desc, setDesc] = useState(() => dialog?.type === 'editDoc' ? dialog.doc.description ?? '' : '')
  const [target, setTarget] = useState<string>(() => {
    if (dialog?.type !== 'move') return ''
    return (dialog.kind === 'doc' ? documents.find(d => d.id === dialog.id)?.folder_id : folders.find(f => f.id === dialog.id)?.parent_id) ?? ''
  })
  const [busy, setBusy] = useState(false)

  if (!dialog) return null

  async function run(fn: () => Promise<{ error: string | null }>) {
    setBusy(true)
    const { error } = await fn()
    if (error) { setBusy(false); onError(error); return }
    onDone()
  }

  if (dialog.type === 'delete') {
    const isDoc = dialog.kind === 'doc'
    return (
      <Dialog open onClose={onClose} fullWidth maxWidth="xs">
        <DialogTitle>Delete {isDoc ? 'document' : 'folder'}?</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 14 }}>
            {isDoc
              ? 'The file will be permanently removed. Any resources or homepage blocks that use it will also be removed.'
              : 'The folder and everything inside it will be permanently removed. Resources that use these documents will also be removed.'}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" color="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" color="error" disabled={busy} onClick={() => run(() => isDoc ? deleteDocument(dialog.id) : deleteFolder(dialog.id))}>Delete</Button>
        </DialogActions>
      </Dialog>
    )
  }

  if (dialog.type === 'move') {
    // A folder can't move into itself or its own descendants
    const blocked = new Set<string>()
    if (dialog.kind === 'folder') {
      blocked.add(dialog.id)
      let grew = true
      while (grew) { grew = false; for (const f of folders) if (f.parent_id && blocked.has(f.parent_id) && !blocked.has(f.id)) { blocked.add(f.id); grew = true } }
    }
    return (
      <Dialog open onClose={onClose} fullWidth maxWidth="xs">
        <DialogTitle>Move to…</DialogTitle>
        <DialogContent>
          <FormControl fullWidth size="small" sx={{ mt: 1 }}>
            <Select value={target} onChange={e => setTarget(e.target.value)} displayEmpty>
              <MenuItem value="">All documents (top level)</MenuItem>
              {folders.filter(f => !blocked.has(f.id)).map(f => <MenuItem key={f.id} value={f.id}>{pathOf(f.id)}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" color="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" disabled={busy} onClick={() => run(() => dialog.kind === 'doc'
            ? updateDocument(dialog.id, { folderId: target || null })
            : moveFolder(dialog.id, target || null))}>Move</Button>
        </DialogActions>
      </Dialog>
    )
  }

  const title = dialog.type === 'newFolder' ? 'New folder' : dialog.type === 'renameFolder' ? 'Rename folder' : 'Document details'
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        <TextField autoFocus size="small" fullWidth label={dialog.type === 'editDoc' ? 'Title' : 'Folder name'} value={text} onChange={e => setText(e.target.value)} slotProps={{ htmlInput: { maxLength: 120 } }} />
        {dialog.type === 'editDoc' && (
          <TextField size="small" fullWidth multiline minRows={2} label="Notes (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" color="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="contained" disabled={busy || !text.trim()} onClick={() => run(() =>
          dialog.type === 'newFolder' ? createFolder(text, folderId)
          : dialog.type === 'renameFolder' ? renameFolder(dialog.folder.id, text)
          : updateDocument(dialog.doc.id, { title: text, description: desc }))}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  )
}
