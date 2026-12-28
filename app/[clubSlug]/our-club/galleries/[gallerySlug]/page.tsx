import { redirect } from 'next/navigation'
import { requirePageEnabled } from '@/lib/page-toggles'

export default async function ClubGalleryRedirect({
  params,
}: {
  params: Promise<{ clubSlug: string; gallerySlug: string }>
}) {
  await requirePageEnabled('galleries')
  const { clubSlug, gallerySlug } = await params
  redirect(`/${clubSlug}/gallery/${gallerySlug}`)
}
