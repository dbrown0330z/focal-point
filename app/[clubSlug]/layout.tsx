import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getClubContext } from '@/lib/club-context'
import { COLOR_ICONS } from '@/lib/brand/icons'

/**
 * Root layout for all club-scoped routes.
 *
 * The middleware resolves the club slug, injects x-club-* headers, and handles
 * auth protection before this layout runs. We just confirm the club was resolved
 * (i.e. the slug is valid) and pass through to child layouts.
 */
export async function generateMetadata(): Promise<Metadata> {
  const ctx = await getClubContext()
  return {
    title: ctx?.clubName ?? 'Focal Point',
    icons: COLOR_ICONS,
  }
}

export default async function ClubSlugLayout({
  children,
}: {
  children: ReactNode
  params: Promise<{ clubSlug: string }>
}) {
  const ctx = await getClubContext()
  if (!ctx) notFound()

  return <>{children}</>
}
