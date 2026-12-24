'use server'

import { revalidatePath } from 'next/cache'
import { createServiceClient } from '@/lib/supabase/service'
import { requireClubId } from '@/lib/club-context'
import type { CompetitionConfig } from '@/types/competition'
import type { Json } from '@/types/database'

export async function saveTemplate(name: string, config: CompetitionConfig) {
  const supabase = createServiceClient()
  const { error } = await supabase
    .from('competition_templates')
    .insert({ name, config: config as unknown as Json, club_id: await requireClubId() })
  if (error) throw new Error(error.message)
  revalidatePath('/admin/competitions/templates')
}

export async function updateTemplate(id: string, name: string, config: CompetitionConfig) {
  const supabase = createServiceClient()
  const { error } = await supabase
    .from('competition_templates')
    .update({ name, config: config as unknown as Json, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('club_id', await requireClubId())
  if (error) throw new Error(error.message)
  revalidatePath('/admin/competitions/templates')
}

export async function deleteTemplate(id: string) {
  const supabase = createServiceClient()
  const { error } = await supabase
    .from('competition_templates')
    .delete()
    .eq('id', id)
    .eq('club_id', await requireClubId())
  if (error) throw new Error(error.message)
  revalidatePath('/admin/competitions/templates')
}

export async function duplicateTemplate(id: string) {
  const supabase = createServiceClient()
  const clubId = await requireClubId()
  const { data: original } = await supabase
    .from('competition_templates')
    .select('name, config')
    .eq('id', id)
    .eq('club_id', clubId)
    .single()
  if (!original) throw new Error('Template not found')
  const { error } = await supabase
    .from('competition_templates')
    .insert({ name: `Copy of ${original.name}`, config: original.config, club_id: clubId })
  if (error) throw new Error(error.message)
  revalidatePath('/admin/competitions/templates')
}
