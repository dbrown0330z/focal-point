'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  Chip,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import {
  CheckCircle,
  Description,
  Error as ErrorIcon,
  FolderOpen,
  Link as LinkIcon,
  UploadFile,
} from '@mui/icons-material'
import { createClient } from '@/lib/supabase/client'
import ClubDocumentPicker from './ClubDocumentPicker'
import { ThumbCard, ResourceRow, VideoCard } from '@/app/[clubSlug]/resources/ResourcesClient'
import type { Resource as MemberResource } from '@/app/[clubSlug]/resources/types'
import type { ResourceCategory, Resource } from './actions'
import {
  createResource,
  updateResource,
  unpublishResource,
  getUploadUrl,
  fetchOgData,
  fetchVideoMeta,
  getSignedUrl,
} from './actions'

// ── Types ────────────────────────────────────────────────────────────────────

type SourceType = 'file' | 'link' | 'doc'
type Visibility = 'public' | 'members' | 'board'

type FormState = {
  sourceType:    SourceType
  title:         string
  description:   string
  categoryId:    string
  visibility:    Visibility
  // file
  filePath:      string
  fileName:      string
  fileMime:      string
  fileSize:      number | null
  // link (covers web links + videos)
  url:           string
  urlHost:       string
  isVideo:       boolean
  videoProvider: string
  videoId:       string
  thumbnailUrl:  string
  clubDocumentId: string
}

const ACCEPT_MIME = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif'
const MAX_BYTES   = 25 * 1024 * 1024

function extractHost(url: string): string {
  try { return new URL(url).hostname } catch { return '' }
}

function looksLikeVideo(url: string): boolean {
  return /youtube\.com|youtu\.be|vimeo\.com/i.test(url)
}


export type FileKind = 'pdf' | 'word' | 'excel' | 'powerpoint' | 'image' | 'file'

export function fileKind(mime: string, name: string): FileKind {
  const m = mime.toLowerCase(), n = name.toLowerCase()
  if (m.startsWith('image/') || /\.(jpe?g|png|webp|gif)$/.test(n)) return 'image'
  if (m.includes('pdf') || n.endsWith('.pdf')) return 'pdf'
  if (m.includes('word') || /\.docx?$/.test(n)) return 'word'
  if (m.includes('sheet') || m.includes('excel') || /\.xlsx?$/.test(n)) return 'excel'
  if (m.includes('presentation') || m.includes('powerpoint') || /\.pptx?$/.test(n)) return 'powerpoint'
  return 'file'
}

/** Downscales any image source (object/data/signed URL) to a small JPEG blob for the member-side thumbnail. */
export async function toThumbBlob(src: string): Promise<Blob | null> {
  try {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('load')); img.src = src })
    const scale = Math.min(1, 480 / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob | null>(res => canvas.toBlob(b => res(b), 'image/jpeg', 0.8))
  } catch {
    return null
  }
}

/** Renders page 1 of a PDF (File or signed URL) to a data URL. Returns null on any failure. */
export async function renderPdfThumb(src: File | string): Promise<string | null> {
  try {
    const pdfjs = await import('pdfjs-dist')
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    const doc = await pdfjs.getDocument(typeof src === 'string' ? { url: src } : { data: await src.arrayBuffer() }).promise
    const page = await doc.getPage(1)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: 480 / base.width })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvas, viewport }).promise
    return canvas.toDataURL('image/jpeg', 0.8)
  } catch {
    return null
  }
}

function useFileThumb(file: File | null, existing: Resource | undefined, filePath: string, kind: FileKind) {
  const key = `${file ? `${file.name}:${file.size}` : ''}|${filePath}|${kind}`
  const [state, setState] = useState<{ key: string; url: string | null }>({ key: '', url: null })
  useEffect(() => {
    if (kind !== 'pdf' && kind !== 'image') return
    let cancelled = false
    let objectUrl: string | null = null
    const done = (url: string | null) => { if (!cancelled) setState({ key, url }) }
    async function run() {
      if (file) {
        if (kind === 'image') { objectUrl = URL.createObjectURL(file); done(objectUrl); return }
        done(await renderPdfThumb(file))
        return
      }
      if (existing?.file_path && existing.file_path === filePath) {
        const { url } = await getSignedUrl(filePath)
        if (!url) return done(null)
        done(kind === 'image' ? url : await renderPdfThumb(url))
      }
    }
    run()
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [key, file, existing, filePath, kind])
  return state.key === key ? state.url : null
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ResourceFormClient({
  categories,
  existing,
  pinnedCount: _pinnedCount,
  clubSlug,
  initialCategoryId,
  onClose,
}: {
  categories:         ResourceCategory[]
  existing?:          Resource
  pinnedCount:        number
  clubSlug:           string
  initialCategoryId?: string
  onClose?:           () => void
}) {
  const router = useRouter()

  const existingSourceType: SourceType =
    existing?.source_type === 'video' || existing?.source_type === 'link' ? 'link'
      : existing?.club_document_id ? 'doc' : 'file'

  const [form, setForm] = useState<FormState>(() => ({
    sourceType:    existingSourceType,
    title:         existing?.title         ?? '',
    description:   existing?.description   ?? '',
    categoryId:    existing?.category_id   ?? initialCategoryId ?? '',
    visibility:    (existing?.visibility as Visibility) ?? 'members',
    filePath:      existing?.file_path     ?? '',
    fileName:      existing?.file_name     ?? '',
    fileMime:      existing?.file_mime     ?? '',
    fileSize:      existing?.file_size     ?? null,
    url:           existing?.url           ?? '',
    urlHost:       existing?.url_host      ?? '',
    isVideo:       existing?.source_type   === 'video',
    videoProvider: existing?.video_provider ?? '',
    videoId:       existing?.video_id      ?? '',
    thumbnailUrl:  existing?.thumbnail_url ?? '',
    clubDocumentId: existing?.club_document_id ?? '',
  }))

  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [urlLoading,  setUrlLoading]  = useState(false)
  const [urlStatus,   setUrlStatus]   = useState<{ ok: boolean; msg: string } | null>(
    // for edit mode, show the URL host immediately
    existing?.url_host ? { ok: true, msg: existing.url_host } : null
  )
  const [saving,    setSaving]    = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pickedFile, setPickedFile] = useState<File | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [docThumb, setDocThumb] = useState<string | null>(null)

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function switchSource(type: SourceType) {
    setForm(f => ({
      ...f,
      sourceType: type,
      url: '', urlHost: '', isVideo: false, videoProvider: '', videoId: '', thumbnailUrl: '',
      ...(type === 'doc' ? { filePath: '', fileName: '', fileMime: '', fileSize: null, clubDocumentId: '' } : {}),
    }))
    setUrlStatus(null)
  }

  // ── File upload ─────────────────────────────────────────────────────────

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_BYTES) {
      setUploadError(`File too large (max 25 MB). This file is ${(file.size / 1048576).toFixed(1)} MB.`)
      return
    }
    setUploadState('uploading')
    setUploadError(null)
    const { path, token, error } = await getUploadUrl(file.name)
    if (error || !path) { setUploadState('error'); setUploadError(error ?? 'Failed to get upload URL'); return }
    const supabase = createClient()
    const { error: uploadErr } = await supabase.storage.from('resources').uploadToSignedUrl(path, token, file)
    if (uploadErr) { setUploadState('error'); setUploadError(uploadErr.message); return }
    setUploadState('done')
    setPickedFile(file)
    setForm(f => ({
      ...f,
      filePath: path,
      fileName: file.name,
      fileMime: file.type,
      fileSize: file.size,
      title:    f.title || file.name.replace(/\.[^.]+$/, ''),
    }))
  }

  // ── URL processing (auto-detects video vs link) ─────────────────────────

  async function handleUrlBlur() {
    const url = form.url.trim()
    if (!url) return
    const host = extractHost(url)
    set('urlHost', host)
    setUrlLoading(true)
    setUrlStatus(null)

    if (looksLikeVideo(url)) {
      const result = await fetchVideoMeta(url)
      setUrlLoading(false)
      if (result.error) {
        setUrlStatus({ ok: false, msg: result.error })
      } else {
        const providerLabel = result.provider === 'youtube' ? 'YouTube' : 'Vimeo'
        setUrlStatus({ ok: true, msg: providerLabel })
        setForm(f => ({
          ...f,
          isVideo:       true,
          videoProvider: result.provider   ?? f.videoProvider,
          videoId:       result.videoId    ?? f.videoId,
          thumbnailUrl:  result.thumbnail  ?? f.thumbnailUrl,
          title:         f.title || result.title || f.title,
          urlHost:       host,
        }))
      }
    } else {
      const { title, description } = await fetchOgData(url)
      setUrlLoading(false)
      setUrlStatus({ ok: true, msg: host })
      setForm(f => ({
        ...f,
        isVideo:     false,
        title:       f.title       || title       || f.title,
        description: f.description || description || f.description,
        urlHost:     host,
      }))
    }
  }

  // ── Save (always publishes) ─────────────────────────────────────────────

  async function save() {
    if (!form.title.trim() || !form.categoryId) {
      setSaveError('Title and category are required.')
      return
    }
    if (form.sourceType === 'doc' && !form.clubDocumentId) {
      setSaveError('Please choose a club document.')
      return
    }
    if (form.sourceType === 'file' && !form.filePath) {
      setSaveError('Please upload a file first.')
      return
    }
    if (form.sourceType === 'link' && !form.url) {
      setSaveError('Please enter a URL.')
      return
    }

    setSaving(true)
    setSaveError(null)

    const dbSourceType = form.isVideo ? 'video' : form.sourceType === 'doc' ? 'file' : form.sourceType

    // File resources: persist a small thumbnail (PDF first page / image) for the member page.
    // thumbnail_url holds a storage path for files (videos keep their remote URL).
    let thumbnailValue: string | null = form.thumbnailUrl || null
    if (form.sourceType === 'doc') {
      thumbnailValue = form.thumbnailUrl || null // shared with the club document
    } else if (form.sourceType === 'file') {
      const needsThumb = !!fileThumb && (!!pickedFile || !existing?.thumbnail_url)
      if (needsThumb) {
        const blob = await toThumbBlob(fileThumb as string)
        if (blob) {
          const up = await getUploadUrl(`${form.fileName}.thumb.jpg`)
          if (up.path && !up.error) {
            const supabase = createClient()
            const { error: thumbErr } = await supabase.storage.from('resources').uploadToSignedUrl(up.path, up.token, blob, { contentType: 'image/jpeg' })
            thumbnailValue = thumbErr ? null : up.path
          }
        } else {
          thumbnailValue = null
        }
      } else if (pickedFile) {
        thumbnailValue = null // new file with no renderable preview (Word, Excel…)
      }
    }

    const payload: Partial<Resource> = {
      source_type:    dbSourceType,
      title:          form.title.trim(),
      description:    form.description.trim() || null,
      category_id:    form.categoryId,
      author:         existing?.author ?? null,
      visibility:     form.visibility,
      is_pinned:      existing?.is_pinned      ?? false,
      show_new_badge: existing?.show_new_badge ?? true,
      review_on:      existing?.review_on      ?? null,
      file_path:      form.filePath  || null,
      file_name:      form.fileName  || null,
      file_mime:      form.fileMime  || null,
      file_size:      form.fileSize,
      url:            form.url       || null,
      url_host:       form.urlHost   || null,
      video_provider: (form.videoProvider as Resource['video_provider']) || null,
      video_id:       form.videoId   || null,
      thumbnail_url:  thumbnailValue,
      club_document_id: form.clubDocumentId || null,
      status:         'published',
      published_at:   existing?.published_at ?? new Date().toISOString(),
    }

    if (existing?.id) {
      const { error } = await updateResource(existing.id, payload)
      if (error) { setSaving(false); setSaveError(error); return }
    } else {
      const { id: _newId, error } = await createResource(payload)
      if (error) { setSaving(false); setSaveError(error ?? 'Failed to create resource'); return }
    }

    setSaving(false)
    if (onClose) { onClose() } else { router.push(`/${clubSlug}/admin/resources`) }
  }

  async function handleUnpublish() {
    if (!existing?.id) return
    setSaving(true)
    await unpublishResource(existing.id)
    setSaving(false)
    if (onClose) { onClose() } else { router.push(`/${clubSlug}/admin/resources`) }
  }

  const kind = fileKind(form.fileMime, form.fileName)
  const fileThumb = useFileThumb(pickedFile, existing, form.filePath, kind)
  const hasSource = form.sourceType === 'doc' ? !!form.clubDocumentId : form.sourceType === 'file' ? !!form.filePath : (!!form.urlHost || !!existing)
  const detailsReady = hasSource && !urlLoading

  const labelSx = { fontSize: 11, fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.04em', mb: 1 } as const

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 0.5 }}>
      {saveError && <Alert severity="error" onClose={() => setSaveError(null)}>{saveError}</Alert>}

      {/* Source toggle */}
      {!existing && (
        <ToggleButtonGroup
          exclusive fullWidth size="small"
          value={form.sourceType}
          onChange={(_, v: SourceType | null) => { if (v) switchSource(v) }}
          aria-label="Resource type"
        >
          <ToggleButton value="file" sx={{ gap: 1, textTransform: 'none', py: 1 }}>
            <UploadFile fontSize="small" /> Upload a file
          </ToggleButton>
          <ToggleButton value="link" sx={{ gap: 1, textTransform: 'none', py: 1 }}>
            <LinkIcon fontSize="small" /> Link or video
          </ToggleButton>
          <ToggleButton value="doc" sx={{ gap: 1, textTransform: 'none', py: 1 }}>
            <FolderOpen fontSize="small" /> Club document
          </ToggleButton>
        </ToggleButtonGroup>
      )}

      {/* Source */}
      {form.sourceType === 'doc' ? (
        <Box>
          {form.clubDocumentId ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.25, borderRadius: 2, bgcolor: 'background.default' }}>
              <CheckCircle sx={{ color: 'success.main', fontSize: 20 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>{form.fileName}</Typography>
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>From Club Documents</Typography>
              </Box>
              {!existing && <Button size="small" variant="outlined" color="secondary" onClick={() => setPickerOpen(true)}>Change</Button>}
            </Box>
          ) : (
            <Button variant="outlined" color="secondary" fullWidth startIcon={<FolderOpen />} onClick={() => setPickerOpen(true)} sx={{ py: 2.5 }}>
              Choose from Club Documents
            </Button>
          )}
          <ClubDocumentPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={d => {
            setPickerOpen(false)
            setDocThumb(null)
            const tp = d.thumbnail_path ?? (fileKind(d.file_mime ?? '', d.file_name) === 'image' ? d.file_path : null)
            if (tp) getSignedUrl(tp).then(r => setDocThumb(r.url))
            setForm(f => ({
              ...f, clubDocumentId: d.id, filePath: d.file_path, fileName: d.file_name, fileMime: d.file_mime ?? '',
              fileSize: d.file_size, thumbnailUrl: d.thumbnail_path ?? '', title: f.title || d.title,
              description: f.description || d.description || '',
            }))
          }} />
        </Box>
      ) : form.sourceType === 'file' ? (
        <Box>
          <input ref={fileInputRef} type="file" accept={ACCEPT_MIME} style={{ display: 'none' }} onChange={handleFileChange} />
          {form.filePath ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.25, borderRadius: 2, bgcolor: 'background.default' }}>
              <CheckCircle sx={{ color: 'success.main', fontSize: 20 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>{form.fileName}</Typography>
                {form.fileSize ? (
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{(form.fileSize / 1048576).toFixed(1)} MB</Typography>
                ) : null}
              </Box>
              <Button size="small" variant="outlined" color="secondary" onClick={() => fileInputRef.current?.click()}>Replace</Button>
            </Box>
          ) : (
            <Box
              role="button" tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click() }}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault()
                const f = e.dataTransfer.files?.[0]
                if (f) handleFileChange({ target: { files: [f] } } as unknown as React.ChangeEvent<HTMLInputElement>)
              }}
              sx={{
                border: '1.5px dashed', borderColor: uploadState === 'error' ? 'error.main' : 'divider',
                borderRadius: 2, py: 4, px: 2, textAlign: 'center', cursor: 'pointer',
                '&:hover, &:focus-visible': { borderColor: 'primary.main', bgcolor: 'action.hover', outline: 'none' },
              }}
            >
              {uploadState === 'uploading' ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={24} />
                  <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Uploading…</Typography>
                </Box>
              ) : (
                <>
                  <UploadFile sx={{ fontSize: 30, color: 'text.secondary', mb: 0.5 }} />
                  <Typography sx={{ fontSize: 14, fontWeight: 500 }}>Drop a file here or click to browse</Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>PDF, Word, Excel, PowerPoint or image · up to 25 MB</Typography>
                </>
              )}
            </Box>
          )}
          {uploadError && <Alert severity="error" sx={{ mt: 1.5, fontSize: 13 }}>{uploadError}</Alert>}
        </Box>
      ) : (
        <Box>
          <TextField
            fullWidth size="small" label="Link URL" placeholder="https://…"
            value={form.url}
            onChange={e => { set('url', e.target.value); setUrlStatus(null) }}
            onBlur={handleUrlBlur}
            slotProps={{ input: { endAdornment: urlLoading ? <CircularProgress size={16} /> : undefined } }}
            helperText={urlStatus ? undefined : 'YouTube and Vimeo links are detected automatically.'}
          />
          {urlStatus && (
            <Box sx={{ mt: 0.75, display: 'flex', alignItems: 'center', gap: 0.75 }}>
              {urlStatus.ok
                ? <CheckCircle sx={{ fontSize: 14, color: 'success.main' }} />
                : <ErrorIcon sx={{ fontSize: 14, color: 'error.main' }} />}
              <Typography sx={{ fontSize: 12, color: urlStatus.ok ? 'text.secondary' : 'error.main' }}>{urlStatus.msg}</Typography>
            </Box>
          )}
        </Box>
      )}

      {detailsReady && (
        <>
          {/* Details */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              fullWidth size="small" label="Title" required
              value={form.title} onChange={e => set('title', e.target.value)}
              slotProps={{ htmlInput: { maxLength: 120 } }}
            />
            <TextField
              fullWidth size="small" multiline minRows={2} label="Description (optional)"
              value={form.description} onChange={e => set('description', e.target.value)}
              slotProps={{ htmlInput: { maxLength: 160 }, formHelperText: { sx: { textAlign: 'right' } } }}
              helperText={`${form.description.length}/160`}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <FormControl size="small" required>
                <InputLabel>Category</InputLabel>
                <Select value={form.categoryId} label="Category" onChange={e => set('categoryId', e.target.value)}>
                  {categories.filter(c => !c.is_system).map(c => (
                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small">
                <InputLabel>Who can see this</InputLabel>
                <Select value={form.visibility} label="Who can see this" onChange={e => set('visibility', e.target.value as Visibility)}>
                  <MenuItem value="public">Public</MenuItem>
                  <MenuItem value="members">Members only</MenuItem>
                  <MenuItem value="board">Admins only</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>

          {/* Preview */}
          <Box>
            <Typography sx={labelSx}>How it will look to members</Typography>
            <MemberPreview form={form} isNew={!existing} fileThumb={fileThumb ?? docThumb} existing={existing} />
          </Box>
        </>
      )}

      {/* Footer */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, pt: 1 }}>
        <Button variant="outlined" color="secondary" disabled={saving}
          onClick={() => onClose ? onClose() : router.push(`/${clubSlug}/admin/resources`)}>
          Cancel
        </Button>
        {existing?.status === 'published' && (
          <Button variant="outlined" color="secondary" onClick={handleUnpublish} disabled={saving}>Unpublish</Button>
        )}
        <Button variant="contained" onClick={save} disabled={saving || !detailsReady}>
          {saving ? <CircularProgress size={18} /> : (existing ? 'Save changes' : 'Add resource')}
        </Button>
      </Box>
    </Box>
  )
}

// ── Preview (uses the real member-page components) ──────────────────────────

function MemberPreview({ form, isNew, fileThumb, existing }: { form: FormState; isNew: boolean; fileThumb: string | null; existing?: Resource }) {
  const now = new Date().toISOString()
  const sourceType = form.isVideo ? 'video' : form.sourceType === 'doc' ? 'file' : form.sourceType
  const r: MemberResource = {
    id: existing?.id ?? 'preview', club_id: '', category_id: form.categoryId,
    source_type: sourceType,
    title: form.title || 'Untitled', description: form.description || null, author: null,
    visibility: form.visibility, status: 'published', is_pinned: false, pinned_order: null, sort_order: 0,
    show_new_badge: isNew, published_at: existing?.published_at ?? now, content_updated_at: null,
    file_path: form.filePath || null, file_name: form.fileName || null, file_mime: form.fileMime || null,
    file_size: form.fileSize, page_count: null,
    url: form.url || null, url_host: form.urlHost || null,
    video_provider: (form.videoProvider as MemberResource['video_provider']) || null,
    video_id: form.videoId || null, duration_seconds: null,
    thumbnail_url: sourceType === 'file' ? fileThumb : (form.thumbnailUrl || null),
    view_count: 0, created_at: now, updated_at: now,
  }
  const noop = () => {}
  const label = { fontSize: 11, color: 'text.secondary', mb: 0.75, display: 'block' } as const
  return (
    <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'var(--surface-0)', fontFamily: 'var(--font-lora), Georgia, serif', pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Typography sx={label}>Thumbnail view</Typography>
        <Box sx={{ maxWidth: 300 }}>
          {r.source_type === 'video'
            ? <VideoCard r={r} onVideoOpen={noop} />
            : <ThumbCard r={r} clubSlug="" />}
        </Box>
      </Box>
      <Box>
        <Typography sx={label}>List view</Typography>
        <ResourceRow r={r} clubSlug="" onVideoOpen={noop} />
      </Box>
    </Box>
  )
}
