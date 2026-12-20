import Link from 'next/link'
import { SectionHeader } from '@/components/marketing/SectionHeader'
import { Reveal } from '@/components/marketing/Reveal'
import { BigCTA } from '@/components/marketing/BigCTA'
import { ScreenshotOr } from '@/components/marketing/ScreenshotOr'
import {
  IconTrophy, IconGavel, IconImage, IconCalendar,
  IconUsers, IconLock, IconSparkle, IconCheck, IconArrow,
} from '@/components/marketing/Icons'

export default function FeaturesPage() {
  return (
    <div className="mkt-page">

      {/* ── HERO ── */}
      <section className="mkt-band" style={{ paddingBottom: 56 }}>
        <div className="mkt-wrap">
          <SectionHeader
            kicker="Features"
            kickerColor="#7A4DAA"
            title={<>Powerful where it counts. <em style={{ color: '#7A4DAA' }}>Quiet everywhere else.</em></>}
            lead="Every tool your club needs — and nothing it doesn't. Focal Point keeps the complexity behind the scenes so your members just see something that works."
          />
        </div>
      </section>

      {/* ── FEATURE BLOCK 1: Competition Management ── */}
      <section className="mkt-band" style={{ paddingTop: 0 }}>
        <div className="mkt-wrap">
          <div className="mkt-grid-2" style={{ gap: 64 }}>
            <Reveal>
              <div>
                <div className="mkt-kicker" style={{ marginBottom: 16 }}>
                  <span className="mkt-kicker-dot" style={{ background: '#E26A3E' }} />
                  Competition Management
                </div>
                <h3 className="mkt-display" style={{ marginBottom: 18 }}>
                  Highly configurable. <em style={{ color: '#E26A3E' }}>Easy for everyone.</em>
                </h3>
                <p style={{ color: 'var(--ink-soft)', marginBottom: 28, fontSize: 17 }}>
                  Set up a competition the way your club actually runs it, in plain language. Members see a
                  simple path: pick the competition, pick a category, pick an image from their library.
                </p>
                <div style={{ display: 'grid', gap: 12, marginBottom: 28 }}>
                  {[
                    'Templates and club defaults, so each month starts ready to go',
                    'Categories, entry limits per member and per category',
                    'Skill levels, with entries and awards by level',
                    'Image size, format and capture-date rules, checked at upload',
                    'Submission windows and results dates on a simple schedule',
                    'Each image enters one competition at a time, withdrawals free it',
                    'Import your member list from a spreadsheet and be running in minutes',
                  ].map((f, i) => (
                    <div key={i} className="mkt-feat-row">
                      <span className="mkt-check"><IconCheck /></span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <Link href="/pricing" className="mkt-btn mkt-btn-primary">
                  Get started <IconArrow />
                </Link>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="mkt-mock">
                <div className="mkt-mock-chrome">
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E26A3E' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E8B14A' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3FA889' }} />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 14, color: 'var(--muted)', marginLeft: 8 }}>
                    New competition · Settings
                  </span>
                </div>
                <div style={{ padding: 20, display: 'grid', gap: 12 }}>
                  {[
                    ['Judging style',        'Scored'],
                    ['Categories',           'Open · Nature · Creative'],
                    ['Entries per member',   '3 total, 1 per category'],
                    ['Skill levels',         'Novice · Advanced · Master'],
                    ['Image rules',          '2048 px long edge · JPEG'],
                    ['Results',              'Reveal at the club meeting'],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '10px 14px', border: '1px solid var(--rule)', borderRadius: 8, background: 'var(--paper)' }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{k}</span>
                      <span style={{ color: 'var(--ink-soft)', fontSize: 14, textAlign: 'right' }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── FEATURE BLOCK 2: Results ── */}
      <section className="mkt-band" style={{ background: 'var(--paper-warm)' }}>
        <div className="mkt-wrap">
          <div className="mkt-grid-2" style={{ gap: 64 }}>
            <Reveal delay={80}>
              <ScreenshotOr slot="results">
              <div className="mkt-mock">
                <div className="mkt-mock-chrome">
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E26A3E' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E8B14A' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3FA889' }} />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>
                    May 2026 · Open · Results
                  </span>
                </div>
                <div style={{ padding: '0 0 8px' }}>
                  <div style={{ padding: '12px 20px', display: 'grid', gridTemplateColumns: '1fr 2fr 60px 100px', gap: 12, borderBottom: '1px solid var(--rule)', background: 'var(--paper-deep)' }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>Rank</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>Title</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>Score</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>Award</span>
                  </div>
                  {[
                    { rank: '1st', member: 'M. Loh',      title: 'Heron at Dawn',     score: '27', award: 'Gold',   awardColor: '#E8B14A' },
                    { rank: '2nd', member: 'D. Okafor',   title: 'Storm Light',        score: '25', award: 'Silver', awardColor: '#A0A0A0' },
                    { rank: '3rd', member: 'A. Pereira',  title: 'Fog and Wire',       score: '23', award: 'Bronze', awardColor: '#C87941' },
                    { rank: '4th', member: 'J. Henrik',   title: 'Last Ferry',         score: '22', award: 'HM',     awardColor: '#7A4DAA' },
                    { rank: '5th', member: 'S. Nakamura', title: 'Market at Close',    score: '21', award: 'HM',     awardColor: '#7A4DAA' },
                    { rank: '6th', member: 'R. Abdi',     title: 'Tide Pool Mirror',   score: '19', award: '—',      awardColor: 'var(--muted)' },
                  ].map((row, i) => (
                    <div key={i} style={{ padding: '14px 20px', display: 'grid', gridTemplateColumns: '1fr 2fr 60px 100px', gap: 12, borderBottom: '1px solid var(--rule)', alignItems: 'center' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--muted)' }}>{row.rank}</span>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{row.title}</div>
                        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)' }}>{row.member}</div>
                      </div>
                      <span style={{ fontFamily: 'var(--serif)', fontSize: 22 }}>{row.score}</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: row.awardColor, letterSpacing: '0.06em' }}>{row.award}</span>
                    </div>
                  ))}
                </div>
              </div>
              </ScreenshotOr>
            </Reveal>
            <Reveal>
              <div>
                <div className="mkt-kicker" style={{ marginBottom: 16 }}>
                  <span className="mkt-kicker-dot" style={{ background: '#3FA889' }} />
                  Results &amp; Awards
                </div>
                <h3 className="mkt-display" style={{ marginBottom: 18 }}>
                  Results that <em style={{ color: '#3FA889' }}>last all year.</em>
                </h3>
                <p style={{ color: 'var(--ink-soft)', marginBottom: 28, fontSize: 17 }}>
                  Great results pages are the start. Focal Point also tracks standings and recognition across the
                  whole club year, so your Photographer of the Year is never a spreadsheet exercise.
                </p>
                <div style={{ display: 'grid', gap: 12, marginBottom: 28 }}>
                  {[
                    'Instant results, with awards and scores per category',
                    'Year-long standings across every competition',
                    'Awards and recognition tracked for each member',
                    'Standings and awards by skill level',
                    'Choose who sees results: members, the public or nobody yet',
                    'Reveal results at your meeting, or publish automatically',
                    'Export results to CSV any time',
                  ].map((f, i) => (
                    <div key={i} className="mkt-feat-row">
                      <span className="mkt-check"><IconCheck /></span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── FEATURE BLOCK 3: Judge Portal ── */}
      <section className="mkt-band">
        <div className="mkt-wrap">
          <div className="mkt-grid-2" style={{ gap: 64 }}>
            <Reveal delay={80}>
              <ScreenshotOr slot="judging">
              <div className="mkt-mock">
                <div className="mkt-mock-chrome">
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E26A3E' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E8B14A' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3FA889' }} />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>
                    Judge Portal · Nature Category
                  </span>
                </div>
                <div style={{ padding: 20 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                    <div style={{ aspectRatio: '4/3', borderRadius: 8, background: 'linear-gradient(135deg, #1B2A20, #3FA889, #CBE7DA)' }} />
                    <div style={{ aspectRatio: '4/3', borderRadius: 8, background: 'linear-gradient(135deg, #0D2433, #3F7FB8, #9DC4E5)' }} />
                  </div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>
                    Score this entry
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[5, 6, 7, 8, 9, 10].map(n => (
                      <button key={n} style={{
                        width: 42, height: 42, borderRadius: 8, border: n === 9 ? '2px solid #7A4DAA' : '1px solid var(--rule)',
                        background: n === 9 ? '#7A4DAA' : 'var(--paper)',
                        color: n === 9 ? 'white' : 'var(--ink)',
                        fontFamily: 'var(--serif)', fontSize: 20,
                        cursor: 'pointer',
                      }}>
                        {n}
                      </button>
                    ))}
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                      <button style={{ height: 42, padding: '0 14px', borderRadius: 8, border: '1px solid var(--rule)', background: 'var(--paper)', fontFamily: 'var(--sans)', fontSize: 13, cursor: 'pointer', color: 'var(--ink-soft)' }}>
                        Skip
                      </button>
                      <button style={{ height: 42, padding: '0 14px', borderRadius: 8, border: 'none', background: '#7A4DAA', color: 'white', fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                        Next →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              </ScreenshotOr>
            </Reveal>
            <Reveal>
              <div>
                <div className="mkt-kicker" style={{ marginBottom: 16 }}>
                  <span className="mkt-kicker-dot" style={{ background: '#7A4DAA' }} />
                  Judge Portal
                </div>
                <h3 className="mkt-display" style={{ marginBottom: 18 }}>
                  A judging experience <em style={{ color: '#7A4DAA' }}>judges actually enjoy.</em>
                </h3>
                <p style={{ color: 'var(--ink-soft)', marginBottom: 28, fontSize: 17 }}>
                  Judges open a private link and a code. No account, no password. They sort entries
                  into buckets, look closer at the details, and score, all in a clean full-screen view.
                </p>
                <div style={{ display: 'grid', gap: 12, marginBottom: 28 }}>
                  {[
                    'Private link and code, no account required',
                    'Drag entries into Strong, Maybe and Weak buckets before scoring',
                    'Full-screen images with details such as title and category',
                    'Multiple judges per competition, with scores combined your way',
                    'Optional or required judge comments',
                    'Blind judging that hides member names',
                    'Access limited to one competition, closing when judging ends',
                  ].map((f, i) => (
                    <div key={i} className="mkt-feat-row">
                      <span className="mkt-check"><IconCheck /></span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── FEATURE BLOCK 4: Galleries ── */}
      <section className="mkt-band" style={{ background: 'var(--paper-warm)' }}>
        <div className="mkt-wrap">
          <div className="mkt-grid-2" style={{ gap: 64 }}>
            <Reveal>
              <div>
                <div className="mkt-kicker" style={{ marginBottom: 16 }}>
                  <span className="mkt-kicker-dot" style={{ background: '#3F7FB8' }} />
                  Club &amp; Member Galleries
                </div>
                <h3 className="mkt-display" style={{ marginBottom: 18 }}>
Show the work to <em style={{ color: '#3F7FB8' }}>anyone you choose.</em>
                </h3>
                <p style={{ color: 'var(--ink-soft)', marginBottom: 28, fontSize: 17 }}>
                  Every member has a personal library that doubles as a portfolio. Make galleries public to
                  show prospective members what your club makes, or keep them private for members only.
                </p>
                <div style={{ display: 'grid', gap: 12, marginBottom: 28 }}>
                  {[
                    'Public or private club galleries',
                    'Public or private member galleries, each member decides',
                    'Personal image library for every member',
                    'Competition entries archived with their awards',
                    'EXIF data kept with each image',
                  ].map((f, i) => (
                    <div key={i} className="mkt-feat-row">
                      <span className="mkt-check"><IconCheck /></span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <ScreenshotOr slot="library">
              <div className="mkt-mock">
                <div className="mkt-mock-chrome">
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E26A3E' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#E8B14A' }} />
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#3FA889' }} />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>
                    M. Loh · Library · 24 images
                  </span>
                </div>
                <div style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[
                    ['#1B2A20', '#3FA889'], ['#0D2433', '#3F7FB8'], ['#3A1A22', '#C9436F'],
                    ['#26143A', '#7A4DAA'], ['#1F1A12', '#E8B14A'], ['#2B2218', '#E26A3E'],
                  ].map(([a, b], i) => (
                    <div key={i} style={{
                      aspectRatio: '4/3', borderRadius: 6,
                      background: `linear-gradient(135deg, ${a}, ${b})`,
                    }} />
                  ))}
                </div>
              </div>
              </ScreenshotOr>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── SUPPORTING CAST ── */}
      <section className="mkt-band" style={{ background: 'var(--surface-teal)' }}>
        <div className="mkt-wrap">
          <SectionHeader
            kicker="Also included"
            kickerColor="#3FA889"
            title={<>Everything else <em style={{ color: '#3FA889' }}>your club needs.</em></>}
            lead="Focal Point ships as a complete platform. No integrations required."
          />
          <div className="mkt-grid-3">
            {([
              { I: IconUsers,    c: '#E26A3E', t: 'Members & Roles',    d: 'Member applications, admin approval, role-based permissions, membership status tracking.' },
              { I: IconCalendar, c: '#3F7FB8', t: 'Events',            d: 'Calendar with competition dates, field trips, workshops, and club meetings. RSVPs included.' },
              { I: IconSparkle,  c: '#7A4DAA', t: 'Announcements',     d: 'Club-wide news feed. Admins post, members read. No social noise — just what matters.' },
              { I: IconImage,    c: '#3FA889', t: 'Image Pipeline',    d: 'Upload once, use everywhere. Library → submission → archive. Images never enter the same form twice.' },
              { I: IconLock,     c: '#C9436F', t: 'Privacy Controls',  d: 'Member-zone content is always gated. Galleries have per-image visibility settings.' },
              { I: IconLock,     c: '#E8B14A', t: 'Security',          d: 'Your club owns its images, and we never sell or share them. Member-zone pages require an approved login, and each image has its own visibility setting. Judges get a temporary link to one competition only, and it stops working when judging ends. All traffic is encrypted, and your data is backed up automatically.' },
            ] as const).map((item, i) => (
              <Reveal key={i} delay={i * 50}>
                <div className="mkt-value-card" style={{ background: 'var(--paper-warm)' }}>
                  <div style={{ color: item.c, marginBottom: 14 }}><item.I /></div>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: 22, margin: '0 0 8px', lineHeight: 1.2 }}>{item.t}</h3>
                  <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 15 }}>{item.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── EASE OF USE CALLOUT ── */}
      <section className="mkt-band">
        <div className="mkt-wrap">
          <Reveal>
            <div className="mkt-card" style={{ background: 'var(--paper-warm)', padding: '48px 40px' }}>
              <div className="mkt-grid-2" style={{ gap: 48, alignItems: 'start' }}>
                <div>
                  <div className="mkt-kicker" style={{ marginBottom: 16 }}>
                    <span className="mkt-kicker-dot" style={{ background: '#3FA889' }} />
                    Designed for real people
                  </div>
                  <h3 className="mkt-display" style={{ marginBottom: 16 }}>
                    Your members are <em style={{ color: '#3FA889' }}>photographers,</em> not software engineers.
                  </h3>
                  <p style={{ color: 'var(--ink-soft)', fontSize: 17 }}>
                    We make every decision with a non-technical club member in mind.
                    If it requires a manual, we redesign it until it doesn&apos;t.
                  </p>
                </div>
                <div style={{ display: 'grid', gap: 18 }}>
                  {[
                    { t: 'Submit in under 60 seconds',    d: 'Pick competition → pick category → pick image. Done. No forms, no uploads, no re-entering titles.' },
                    { t: 'Mobile-first everywhere',       d: 'Members browse results, check scores, and submit from their phones. Every page works beautifully at any size.' },
                    { t: 'Admin tools that make sense',   d: 'The admin panel uses plain language, not jargon. Your club secretary can manage everything without training.' },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', gap: 14 }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#3FA889', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                        <IconCheck />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>{item.t}</div>
                        <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: 15 }}>{item.d}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <BigCTA />
    </div>
  )
}
