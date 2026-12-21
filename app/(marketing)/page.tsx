import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import Link from 'next/link'
import { CharityLogos } from '@/components/marketing/CharityLogos'
import { ApertureRing } from '@/components/marketing/ApertureRing'
import { SectionHeader } from '@/components/marketing/SectionHeader'
import { ClubLogoStrip } from '@/components/marketing/ClubLogoStrip'
import {
  SHOW_CLUB_LOGOS, SHOW_DONATION_CALLOUT, SHOW_CHARITY_LOGOS, DONATION_PERCENT, CHARITIES,
} from '@/lib/marketing/config'
import { Reveal } from '@/components/marketing/Reveal'
import { BigCTA } from '@/components/marketing/BigCTA'
import {
  IconTrophy, IconImage,
  IconGavel, IconStar, IconArrow, IconCheck,
} from '@/components/marketing/Icons'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>
}) {
  const params = await searchParams
  // Auth redirect: logged-in members with an active club go straight there.
  // Skip when ref=app so footer logo links from inside the app land here.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user && params.ref !== 'app') {
    // Use service client to bypass RLS — auth is already verified above
    const admin = createServiceClient()
    const { data: membership } = await admin
      .from('club_memberships')
      .select('club_id')
      .eq('user_id', user.id)
      .eq('membership_status', 'active')
      .limit(1)
      .maybeSingle()

    if (membership?.club_id) {
      const { data: club } = await admin
        .from('clubs')
        .select('slug')
        .eq('id', membership.club_id)
        .maybeSingle()
      if (club?.slug) redirect(`/${club.slug}`)
    }
  }

  return (
    <div className="mkt-page">

      {/* ── HERO ── */}
      <section className="mkt-hero">
        <div className="mkt-wrap mkt-hero-grid">
          <div>
            <div className="mkt-kicker" style={{ marginBottom: 22 }}>
              <span className="mkt-kicker-dot" />
              Software for camera clubs
            </div>
            <h1 className="mkt-display" style={{ marginBottom: 22 }}>
              Bring your whole club <em style={{ color: '#E26A3E' }}>into focus.</em>
            </h1>
            <p className="mkt-lead" style={{ marginBottom: 30 }}>
              Competitions, judging, members and results, all in one place.
              Built by people who actually love photography.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/start" className="mkt-btn mkt-btn-blue">
                Start your club <IconArrow />
              </Link>
              <Link href="/features" className="mkt-btn mkt-btn-ghost">
                See features
              </Link>
            </div>
            <div className="mkt-chiprow" style={{ marginTop: 28 }}>
              <span className="mkt-chip"><span className="mkt-chip-swatch" style={{ background: '#3FA889' }} />60-day free trial</span>
              <span className="mkt-chip"><span className="mkt-chip-swatch" style={{ background: '#3F7FB8' }} />No card required</span>
            </div>
          </div>
          <ApertureRing name="hero" stages={false} />
        </div>
      </section>

      {/* ── SAMPLE CLUB LOGOS (hidden until real customers; see lib/marketing/config.ts) ── */}
      {SHOW_CLUB_LOGOS && <ClubLogoStrip />}

      {/* ── VALUE PROPS ── */}
      <section className="mkt-band">
        <div className="mkt-wrap">
          <SectionHeader
            kicker="Why Focal Point"
            title={<>Competitions your members <em style={{ color: '#3FA889' }}>actually understand.</em></>}
            lead={<>Current club management tools feel twenty years old, over-complicated and hard to use. Focal Point changes all of that. It&apos;s easy to set up, manage and use, whether you&apos;re a member, a judge or an admin.<br /><br />Our sole focus is a tool that is incredibly easy and intuitive for everyone. Camera club software should be the engine that keeps the club moving, growing and connected: members enter in a few taps, judges need no account, and results and awards are ready when the judging ends.</>}
          />
          <div className="mkt-grid-3">
            {([
              { c: '#E26A3E', t: 'Highly configurable, easy to use', d: 'Judging styles, categories, skill levels, awards, entry limits, image rules and schedules are all set in plain language. Save your club defaults once and start each month from a template.', I: IconTrophy },
              { c: '#7A4DAA', t: 'Judges need no account',           d: 'Judges open a private link and a code, with no sign-up and no passwords. Access is limited to one competition and closes when judging ends. Several judges can score the same competition.', I: IconGavel },
              { c: '#3FA889', t: 'Awards that last all year',        d: 'Results go well beyond a single night. Track year-long standings, awards and recognition by member and by skill level, and export results whenever you need them.', I: IconStar },
            ] as const).map((v, i) => (
              <Reveal key={i} delay={i * 80}>
                <div className="mkt-card" style={{ padding: 32 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: v.c, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                    <v.I />
                  </div>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: 24, margin: '0 0 10px', lineHeight: 1.15 }}>{v.t}</h3>
                  <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{v.d}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Switching callout */}
          <Reveal>
            <div className="mkt-card" style={{ marginTop: 48, padding: '36px 40px', background: 'var(--paper-warm)' }}>
              <div className="mkt-grid-2" style={{ gap: 40, alignItems: 'center' }}>
                <div>
                  <div className="mkt-kicker" style={{ marginBottom: 14 }}>
                    <span className="mkt-kicker-dot" style={{ background: '#3F7FB8' }} />
                    Switching from another system?
                  </div>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: 28, margin: '0 0 10px', lineHeight: 1.15 }}>
                    Bring your members with you in minutes.
                  </h3>
                  <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 17 }}>
                    Already using one of those tough-to-use applications? We make it easy to move your
                    membership over. Export the list, import it here, and with one button everyone gets an
                    email to create a new login in Focal Point and they&apos;re good to go!
                  </p>
                </div>
                <div style={{ display: 'grid', gap: 12 }}>
                  {[
                    'Import your member list from a spreadsheet (CSV)',
                    'Email the whole membership to set up new accounts quickly',
                    'Export your member list any time, so you are never locked in',
                  ].map((f, i) => (
                    <div key={i} className="mkt-feat-row">
                      <span className="mkt-check"><IconCheck /></span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── FEATURE TEASERS ── */}
      <section className="mkt-band" style={{ background: 'var(--surface-amber)', padding: '96px 0' }}>
        <div className="mkt-wrap">
          <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', marginBottom: 48, gap: 32, flexWrap: 'wrap' }}>
            <div style={{ maxWidth: '44ch' }}>
              <div className="mkt-kicker" style={{ marginBottom: 16 }}>
                <span className="mkt-kicker-dot" style={{ background: '#7A4DAA' }} />
                What&apos;s inside
              </div>
              <h2 className="mkt-display">A full kit. <em>Nothing extra.</em></h2>
            </div>
            <Link href="/features" className="mkt-btn mkt-btn-ghost">
              Tour every feature <IconArrow />
            </Link>
          </div>
          <div className="mkt-grid-4">
            {([
              { c: '#E26A3E', t: 'Competition Management', d: 'Highly configurable, yet simple for members to enter and for admins to run.', I: IconTrophy },
              { c: '#3FA889', t: 'Results & Awards',       d: 'Instant results, plus year-long standings, awards and recognition.',         I: IconStar   },
              { c: '#7A4DAA', t: 'Judge Portal',           d: 'Triage buckets, details, comments and multiple judges. No account needed.',  I: IconGavel  },
              { c: '#3F7FB8', t: 'Club & Member Galleries', d: 'Public or private galleries to showcase your club and its members.',        I: IconImage  },
            ] as const).map((f, i) => (
              <Reveal key={i} delay={i * 60}>
                <div className="mkt-card" style={{ background: 'var(--paper-warm)' }}>
                  <div className="mkt-card-accent" style={{ background: f.c }} />
                  <div style={{ color: f.c, marginBottom: 14 }}><f.I /></div>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: 22, margin: '0 0 8px', lineHeight: 1.2 }}>{f.t}</h3>
                  <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 15 }}>{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── SOCIAL PROOF ── */}
      <section className="mkt-band">
        <div className="mkt-wrap">
          <div className="mkt-grid-2">
            <Reveal>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute', top: -28, left: -8,
                  fontFamily: 'var(--serif)', fontSize: 160,
                  lineHeight: 1, color: '#C9436F', pointerEvents: 'none', userSelect: 'none',
                }}>&ldquo;</div>
                <blockquote style={{
                  margin: 0, fontSize: 32, lineHeight: 1.25, color: 'var(--ink)',
                  fontStyle: 'italic', textWrap: 'balance', paddingTop: 24,
                  fontFamily: 'var(--serif)',
                }}>
                  Our monthly competition used to take two evenings to score by hand. Now I push one button
                  and the awards print themselves. The members noticed within a week.
                </blockquote>
                <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 999, background: 'linear-gradient(135deg, #C9436F, #E8B14A)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Marguerite Loh</div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                      President · Northshore Photography Society
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div style={{ background: 'var(--ink)', color: 'var(--paper)', borderRadius: 16, padding: 40, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                {([
                  { n: '500+',  l: 'Active clubs',        c: '#E8B14A' },
                  { n: '12k',   l: 'Competitions judged', c: '#E26A3E' },
                  { n: '240k',  l: 'Images managed',      c: '#3FA889' },
                  { n: '99.9%', l: 'Platform uptime',     c: '#3F7FB8' },
                ] as const).map((s, i) => (
                  <div key={i}>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: 56, lineHeight: 1, color: s.c }}>{s.n}</div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 14, letterSpacing: '0.06em', color: '#E8E2D3', marginTop: 8, textTransform: 'uppercase' }}>{s.l}</div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
          <div className="mkt-grid-3" style={{ marginTop: 64 }}>
            {([
              { q: "It feels like our club's website grew up. Judges thank us now.",    n: 'David Okafor',  r: 'Competition Chair · Riverbend CC' },
              { q: 'Setup took an evening, not a quarter. That alone was worth it.',    n: 'Aiko Pereira',  r: 'Secretary · Coastal Frame Society' },
              { q: 'The judge portal is the cleanest piece of software in my life.',    n: 'Jonas Henrik',  r: 'Visiting Judge' },
            ] as const).map((t, i) => (
              <Reveal key={i} delay={i * 60}>
                <div className="mkt-card">
                  <IconStar />
                  <p style={{ fontFamily: 'var(--serif)', fontSize: 19, lineHeight: 1.35, marginTop: 12, marginBottom: 18, color: 'var(--ink)' }}>
                    &ldquo;{t.q}&rdquo;
                  </p>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{t.n}</div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', letterSpacing: '0.08em' }}>{t.r}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING TEASER ── */}
      <section className="mkt-band" style={{ background: 'var(--surface-teal)', padding: '96px 0' }}>
        <div className="mkt-wrap">
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div className="mkt-kicker" style={{ justifyContent: 'center', marginBottom: 16 }}>
              <span className="mkt-kicker-dot" style={{ background: '#3FA889' }} />
              Simple, transparent pricing
            </div>
            <h2 className="mkt-display" style={{ marginBottom: 16 }}>
              All features. <em style={{ color: '#3FA889' }}>Every plan.</em>
            </h2>
            <p className="mkt-lead" style={{ maxWidth: '48ch', margin: '0 auto 8px' }}>
              No add-ons, no feature gates. Online judging, galleries, email, and everything else
              comes standard — the only thing that changes is how many members your club needs.
            </p>
          </div>

          {/* Tier row */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
            maxWidth: 900,
            margin: '0 auto 32px',
          }}>
            {([
              { name: 'Starter',   price: 149, members: 'Up to 30',  featured: false },
              { name: 'Club',      price: 279, members: 'Up to 75',  featured: true  },
              { name: 'Pro',       price: 449, members: 'Up to 150', featured: false },
              { name: 'Unlimited', price: 699, members: 'Up to 300', featured: false },
            ] as const).map((tier) => (
              <Reveal key={tier.name}>
                <div style={{
                  background: tier.featured ? 'var(--teal)' : 'var(--paper-warm)',
                  border: tier.featured ? '2px solid var(--teal)' : '1.5px solid var(--rule)',
                  borderRadius: 12,
                  padding: '20px 20px 18px',
                  color: tier.featured ? 'white' : 'var(--ink)',
                  position: 'relative',
                }}>
                  {tier.featured && (
                    <div style={{
                      position: 'absolute', top: -11, left: '50%', transform: 'translateX(-50%)',
                      background: 'var(--amber)', color: 'var(--ink)',
                      fontSize: 14, fontWeight: 700, letterSpacing: '0.08em',
                      textTransform: 'uppercase', padding: '3px 10px', borderRadius: 99,
                      fontFamily: 'var(--mono)', whiteSpace: 'nowrap',
                    }}>Most popular</div>
                  )}
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 14, letterSpacing: '0.06em', textTransform: 'uppercase', opacity: 0.6, marginBottom: 6 }}>
                    {tier.name}
                  </div>
                  <div style={{ fontFamily: 'var(--serif)', fontSize: 36, lineHeight: 1, fontWeight: 700, marginBottom: 4 }}>
                    ${tier.price}
                  </div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 14, opacity: 0.6, marginBottom: 12 }}>per year</div>
                  <div style={{ fontSize: 14, fontWeight: 600, opacity: tier.featured ? 1 : 0.85 }}>{tier.members}</div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Feature bullets */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '8px 32px',
            maxWidth: 860,
            margin: '0 auto 40px',
          }}>
            {[
              'Online judging portal included',
              'Unlimited competitions & categories',
              'Member image library & galleries',
              'Automated results & awards',
              'Club website & public pages',
              'Events, calendar & email',
            ].map((f) => (
              <div key={f} className="mkt-feat-row" style={{ fontSize: 14 }}>
                <span className="mkt-check"><IconCheck /></span>
                <span style={{ color: 'var(--ink)' }}>{f}</span>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <Link href="/pricing" className="mkt-btn mkt-btn-blue">
              See full pricing <IconArrow />
            </Link>
            <p style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', margin: 0, letterSpacing: '0.04em' }}>
              60-day free trial · No credit card required
            </p>
          </div>
        </div>
      </section>

      {SHOW_DONATION_CALLOUT && (
        <section className="mkt-band" style={{ background: 'var(--paper-warm)' }}>
          <div className="mkt-wrap" style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
            <div className="mkt-kicker" style={{ marginBottom: 14, justifyContent: 'center' }}>
              <span className="mkt-kicker-dot" style={{ background: '#3FA889' }} />
              Giving back
            </div>
            <h2 className="mkt-display" style={{ marginBottom: 16 }}>Helping photography grow</h2>
            <p style={{ fontSize: 17, color: 'var(--ink-soft)', margin: 0, lineHeight: 1.6 }}>
              We want photography to reach as many people as possible. That&apos;s why {DONATION_PERCENT}% of every
              subscription fee goes to a charity your club chooses when it signs up: {CHARITIES[0].name} or
              the {CHARITIES[1].name}.
            </p>
            {SHOW_CHARITY_LOGOS ? (
              <div style={{ marginTop: 24 }}><CharityLogos height={64} /></div>
            ) : (
              <div style={{ display: 'flex', gap: 28, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', marginTop: 20 }}>
                {CHARITIES.map(c => (
                  <a key={c.name} href={c.url} target="_blank" rel="noopener noreferrer"
                     style={{ color: 'var(--ink)', textDecoration: 'underline', fontSize: 16 }}>
                    {c.name}
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <BigCTA />
    </div>
  )
}
