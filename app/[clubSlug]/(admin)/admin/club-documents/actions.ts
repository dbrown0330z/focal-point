'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'

export type DocFolder = {
  id: string; parent_id: string | null; name: string; created_at: string
}
export type ClubDocument = {
  id: string; folder_id: string | null; title: string; description: string | null
  file_path: string; file_name: string; file_mime: string | null; file_size: number | null
  thumbnail_path: string | null; created_at: string
}

const BUCKET = 'resources'
const BLOCKED_EXT = /\.(exe|bat|cmd|com|msi|scr|sh|js|vbs|ps1|jar|app|dmg)$/i

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => createServiceClient() as any

export async function listDocumentData(): Promise<{ folders: DocFolder[]; documents: ClubDocument[] }> {
  const clubId = await requireClubId()
  const [f, d] = await Promise.all([
    db().from('club_document_folders').select('id,parent_id,name,created_at').eq('club_id', clubId).order('name'),
    db().from('club_documents').select('id,folder_id,title,description,file_path,file_name,file_mime,file_size,thumbnail_path,created_at').eq('club_id', clubId).order('created_at', { ascending: false }),
  ])
  return { folders: (f.data ?? []) as DocFolder[], documents: (d.data ?? []) as ClubDocument[] }
}

export async function getDocUploadUrl(fileName: string): Promise<{ path: string; token: string; error: string | null }> {
  const clubId = await requireClubId()
  if (BLOCKED_EXT.test(fileName)) return { path: '', token: '', error: 'This file type is not allowed.' }
  const path = `${clubId}/docs/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const { data, error } = await createServiceClient().storage.from(BUCKET).createSignedUploadUrl(path)
  if (error || !data) return { path: '', token: '', error: error?.message ?? 'Failed to get upload URL' }
  return { path: data.path, token: data.token, error: null }
}

export async function getDocFileUrl(paths: string[], download?: string): Promise<Record<string, string>> {
  const clubId = await requireClubId()
  const own = paths.filter(p => p.startsWith(`${clubId}/`))
  if (own.length === 0) return {}
  const out: Record<string, string> = {}
  if (download) {
    const { data } = await createServiceClient().storage.from(BUCKET).createSignedUrl(own[0], 3600, { download })
    if (data?.signedUrl) out[own[0]] = data.signedUrl
    return out
  }
  const { data } = await createServiceClient().storage.from(BUCKET).createSignedUrls(own, 3600)
  for (const row of data ?? []) if (row.path && row.signedUrl) out[row.path] = row.signedUrl
  return out
}

export async function createDocument(input: {
  folderId: string | null; title: string; filePath: string; fileName: string
  fileMime: string | null; fileSize: number | null; thumbnailPath: string | null
}): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  if (!input.filePath.startsWith(`${clubId}/docs/`)) return { error: 'Invalid file path.' }
  const { error } = await db().from('club_documents').insert({
    club_id: clubId, folder_id: input.folderId, title: input.title.trim() || input.fileName,
    file_path: input.filePath, file_name: input.fileName, file_mime: input.fileMime,
    file_size: input.fileSize, thumbnail_path: input.thumbnailPath,
  })
  if (error) return { error: error.message }
  revalidatePath('/admin/club-documents')
  return { error: null }
}

export async function updateDocument(id: string, patch: { title?: string; description?: string | null; folderId?: string | null }): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (patch.title !== undefined) row.title = patch.title.trim()
  if (patch.description !== undefined) row.description = patch.description?.trim() || null
  if (patch.folderId !== undefined) row.folder_id = patch.folderId
  const { error } = await db().from('club_documents').update(row).eq('id', id).eq('club_id', clubId)
  return { error: error?.message ?? null }
}

export async function deleteDocument(id: string): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  const { data: doc } = await db().from('club_documents').select('file_path,thumbnail_path').eq('id', id).eq('club_id', clubId).single()
  if (!doc) return { error: 'Not found.' }
  const { error } = await db().from('club_documents').delete().eq('id', id).eq('club_id', clubId)
  if (error) return { error: error.message }
  const paths = [doc.file_path, doc.thumbnail_path].filter(Boolean) as string[]
  if (paths.length) await createServiceClient().storage.from(BUCKET).remove(paths)
  revalidatePath('/admin/club-documents')
  return { error: null }
}

export async function createFolder(name: string, parentId: string | null): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  if (!name.trim()) return { error: 'Folder name is required.' }
  const { error } = await db().from('club_document_folders').insert({ club_id: clubId, parent_id: parentId, name: name.trim() })
  return { error: error?.message ?? null }
}

export async function renameFolder(id: string, name: string): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  if (!name.trim()) return { error: 'Folder name is required.' }
  const { error } = await db().from('club_document_folders').update({ name: name.trim(), updated_at: new Date().toISOString() }).eq('id', id).eq('club_id', clubId)
  return { error: error?.message ?? null }
}

export async function moveFolder(id: string, parentId: string | null): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  // Prevent moving a folder into itself or one of its descendants.
  const { data } = await db().from('club_document_folders').select('id,parent_id').eq('club_id', clubId)
  const parentOf = new Map<string, string | null>((data ?? []).map((f: { id: string; parent_id: string | null }) => [f.id, f.parent_id]))
  for (let cur = parentId; cur; cur = parentOf.get(cur) ?? null) {
    if (cur === id) return { error: 'A folder cannot be moved into itself.' }
  }
  const { error } = await db().from('club_document_folders').update({ parent_id: parentId }).eq('id', id).eq('club_id', clubId)
  return { error: error?.message ?? null }
}

export async function deleteFolder(id: string): Promise<{ error: string | null }> {
  const clubId = await requireClubId()
  // Collect this folder and all descendants, then remove their stored files.
  const { data: folders } = await db().from('club_document_folders').select('id,parent_id').eq('club_id', clubId)
  const ids = new Set<string>([id])
  let grew = true
  while (grew) {
    grew = false
    for (const f of (folders ?? []) as { id: string; parent_id: string | null }[]) {
      if (f.parent_id && ids.has(f.parent_id) && !ids.has(f.id)) { ids.add(f.id); grew = true }
    }
  }
  const { data: docs } = await db().from('club_documents').select('file_path,thumbnail_path').eq('club_id', clubId).in('folder_id', [...ids])
  const { error } = await db().from('club_document_folders').delete().eq('id', id).eq('club_id', clubId)
  if (error) return { error: error.message }
  const paths = ((docs ?? []) as { file_path: string; thumbnail_path: string | null }[]).flatMap(d => [d.file_path, d.thumbnail_path]).filter(Boolean) as string[]
  if (paths.length) await createServiceClient().storage.from(BUCKET).remove(paths)
  revalidatePath('/admin/club-documents')
  return { error: null }
}
