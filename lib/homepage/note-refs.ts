import { createServiceClient } from '@/lib/supabase/service'
import type { ContentNote } from './types'
import type { NoteRef } from '@/components/home/CustomContentGrid'

/** Looks up the resources / club documents referenced by content-block notes. Keys are `resource:<id>` / `document:<id>`. */
export async function resolveNoteRefs(
  notes: ContentNote[], clubId: string, clubSlug: string, visibilityLevels: string[],
): Promise<Record<string, NoteRef>> {
  const out: Record<string, NoteRef> = {}
  const resIds = [...new Set(notes.filter(n => n.kind === 'resource' && n.refId).map(n => n.refId as string))]
  const docIds = [...new Set(notes.filter(n => n.kind === 'document' && n.refId).map(n => n.refId as string))]
  if (resIds.length === 0 && docIds.length === 0) return out
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svc = createServiceClient() as any
  const extLabel = (name: string | null) => (name?.split('.').pop() ?? 'FILE').slice(0, 4).toUpperCase()
  const [resRes, docRes] = await Promise.all([
    resIds.length ? svc.from('resources').select('id,title,description,source_type,thumbnail_url,file_name,url_host,visibility').eq('club_id', clubId).eq('status', 'published').in('id', resIds).in('visibility', visibilityLevels) : { data: [] },
    docIds.length ? svc.from('club_documents').select('id,title,description,thumbnail_path,file_path,file_mime,file_name').eq('club_id', clubId).in('id', docIds) : { data: [] },
  ])
  const paths: string[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const r of (resRes.data ?? []) as any[]) if (r.source_type === 'file' && r.thumbnail_url && !r.thumbnail_url.startsWith('http')) paths.push(r.thumbnail_url)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const d of (docRes.data ?? []) as any[]) {
    if (d.thumbnail_path) paths.push(d.thumbnail_path)
    else if ((d.file_mime ?? '').startsWith('image/')) paths.push(d.file_path)
  }
  const signed = new Map<string, string>()
  if (paths.length) {
    const { data: urls } = await svc.storage.from('resources').createSignedUrls(paths, 3600)
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl)
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const r of (resRes.data ?? []) as any[]) {
    out[`resource:${r.id}`] = {
      title: r.title, description: r.description, href: `/${clubSlug}/r/${r.id}`,
      thumbUrl: r.source_type === 'file' ? (signed.get(r.thumbnail_url) ?? null) : (r.thumbnail_url ?? null),
      isVideo: r.source_type === 'video',
      fileLabel: r.source_type === 'file' ? extLabel(r.file_name) : (r.url_host ?? 'LINK'),
    }
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const d of (docRes.data ?? []) as any[]) {
    out[`document:${d.id}`] = {
      title: d.title, description: d.description, href: `/${clubSlug}/d/${d.id}`,
      thumbUrl: signed.get(d.thumbnail_path ?? d.file_path) ?? null, isVideo: false, fileLabel: extLabel(d.file_name),
    }
  }
  return out
}
