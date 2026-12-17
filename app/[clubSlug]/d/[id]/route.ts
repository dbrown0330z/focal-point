import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getClubContext } from '@/lib/club-context'
import type { ContentBlock } from '@/lib/homepage/types'

export const dynamic = 'force-dynamic'

/**
 * Opens a Club Document that an admin has placed in a homepage content block.
 * Club Documents are otherwise admin-only, so a document is only served when an enabled
 * homepage block references it (and signed-out visitors only get blocks shown to anonymous visitors).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ clubSlug: string; id: string }> }
) {
  const { id } = await params
  const ctx = await getClubContext()
  if (!ctx) return new NextResponse('Not found', { status: 404 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createServiceClient() as any

  const { data: settings } = await admin.from('club_settings').select('homepage_blocks').eq('club_id', ctx.clubId).maybeSingle()
  const blocks = (settings?.homepage_blocks as ContentBlock[] | null) ?? []
  const referenced = blocks.some(b =>
    b.enabled && b.type === 'custom-content' && (user || b.visibleToAnonymous !== false) &&
    (b.customContentSettings?.notes ?? []).some(n => n.kind === 'document' && n.refId === id))
  if (!referenced) return new NextResponse('Not found', { status: 404 })

  const { data: doc } = await admin.from('club_documents').select('file_path,file_name,file_mime').eq('id', id).eq('club_id', ctx.clubId).maybeSingle()
  if (!doc) return new NextResponse('Not found', { status: 404 })

  const download = req.nextUrl.searchParams.get('download') === '1'
  const inline = !download && (doc.file_mime?.includes('pdf') || doc.file_mime?.startsWith('image/'))
  const { data: signed, error } = await admin.storage.from('resources').createSignedUrl(doc.file_path, 3600, { download: inline ? undefined : doc.file_name })
  if (error || !signed?.signedUrl) return new NextResponse('Could not generate file link', { status: 500 })
  return NextResponse.redirect(signed.signedUrl)
}
