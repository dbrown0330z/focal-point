import { createServiceClient } from '@/lib/supabase/service'
import UnderConstructionIllustration from '@/components/illustrations/UnderConstructionIllustration'

export default async function ComingSoonPage({
  params,
}: {
  params: Promise<{ clubSlug: string }>
}) {
  const { clubSlug } = await params
  const admin = createServiceClient()

  const { data: club } = await admin
    .from('clubs')
    .select('name')
    .eq('slug', clubSlug)
    .maybeSingle()

  const clubName = club?.name ?? 'This club'

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--surface-0)',
        padding: '24px',
        fontFamily: 'var(--font-primary)',
      }}
    >
      <div style={{ marginBottom: 16, maxWidth: '100%' }}>
        <UnderConstructionIllustration width={340} />
      </div>

      <h1
        style={{
          fontSize: 26,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          color: 'var(--text-primary)',
          margin: '0 0 8px',
          textAlign: 'center',
        }}
      >
        {clubName}
      </h1>

      <p
        style={{
          fontSize: 15,
          color: 'var(--text-secondary)',
          margin: '0 0 32px',
          textAlign: 'center',
          maxWidth: 360,
          lineHeight: 1.6,
        }}
      >
        We&rsquo;re getting things set up. Check back soon.
      </p>

      <a
        href={`/${clubSlug}/login`}
        style={{
          fontSize: 13,
          color: 'var(--text-tertiary)',
          textDecoration: 'none',
        }}
      >
        Club admin sign in →
      </a>
    </div>
  )
}
