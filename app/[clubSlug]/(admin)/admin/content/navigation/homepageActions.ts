'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import { markSetupStep } from '@/lib/setup-progress'
import type { ContentBlock, ContentNote } from '@/lib/homepage/types'
import { resolveNoteRefs } from '@/lib/homepage/note-refs'
import type { NoteRef } from '@/components/home/CustomContentGrid'
import { requireClubSlug } from '@/lib/club-context'
import type { Json } from '@/types/database'

export async function saveHomepageBlocks(
  blocks:    ContentBlock[],
  publish:   boolean = false,
  clubSlug?: string,
): Promise<{ error?: string }> {
  const supabase = createServiceClient()

  let clubId: string
  try {
    clubId = await requireClubId()
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'No club context' }
  }

  const { error } = await supabase
    .from('club_settings')
    .upsert(
      { club_id: clubId, homepage_blocks: blocks as unknown as Json },
      { onConflict: 'club_id' },
    )

  if (error) return { error: error.message }

  await markSetupStep('site-pages')
  await markSetupStep('homepage')
  revalidatePath(`/${clubSlug}/admin/content/navigation`)

  if (publish) {
    revalidatePath('/', 'layout')
    if (clubSlug) revalidatePath(`/${clubSlug}`)
  }

  return {}
}

/** Resolves resources / club documents referenced in content blocks, for the admin live preview. */
export async function fetchNoteRefs(notes: ContentNote[]): Promise<Record<string, NoteRef>> {
  const [clubId, clubSlug] = await Promise.all([requireClubId(), requireClubSlug()])
  return resolveNoteRefs(notes, clubId, clubSlug, ['public', 'members', 'board'])
}
