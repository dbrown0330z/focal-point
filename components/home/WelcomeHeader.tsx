import { createClient } from '@/lib/supabase/server'

// ─── Date helpers ─────────────────────────────────────────────────────────────

function formatHeaderDate(date: Date, tz: string): string {
  return date
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: tz })
    .toUpperCase()
}

// ─── Greeting pool ────────────────────────────────────────────────────────────

const GREETINGS_ANY       = ['Welcome back', 'Howdy', 'Great to see you', 'Greetings', 'Right on time', 'Aloha', 'Buongiorno', 'Ciao']
const GREETINGS_MORNING   = ['Good morning', "Mornin'", 'Bonjour']
const GREETINGS_AFTERNOON = ['Good afternoon', 'Good day', 'Bonjour']
const GREETINGS_EVENING   = ['Good evening', "Evenin'"]

// Day-of-week greetings — keyed by JS day index (0 = Sunday)
const GREETINGS_DOW: Partial<Record<number, string>> = {
  1: 'Happy Monday',
  3: 'Happy hump day',
  5: 'TGIF',
}

function pickGreeting(date: Date, tz: string): string {
  // Day-of-week greeting always wins when one is defined for today
  const dowStr = date.toLocaleString('en-US', { weekday: 'long', timeZone: tz })
  const dowMap: Record<string, number> = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }
  const dow = dowMap[dowStr]
  if (dow !== undefined && GREETINGS_DOW[dow]) return GREETINGS_DOW[dow]!

  const hour = parseInt(
    date.toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: tz }),
    10,
  )

  // 30 % chance of an any-time greeting regardless of hour
  if (Math.random() < 0.3) {
    return GREETINGS_ANY[Math.floor(Math.random() * GREETINGS_ANY.length)]
  }

  if (hour >= 5 && hour < 12) {
    return GREETINGS_MORNING[Math.floor(Math.random() * GREETINGS_MORNING.length)]
  }
  if (hour >= 12 && hour < 18) {
    return GREETINGS_AFTERNOON[Math.floor(Math.random() * GREETINGS_AFTERNOON.length)]
  }
  return GREETINGS_EVENING[Math.floor(Math.random() * GREETINGS_EVENING.length)]
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  valueSuffix,
  icon,
  href,
}: {
  label:        string
  value:        string
  valueSuffix?: string
  icon?:        React.ReactNode
  href?:        string
}) {
  const valueStyle: React.CSSProperties = {
    fontFamily: 'var(--font-lora, Georgia, serif)',
    fontSize:   26,
    fontWeight: 400,
    lineHeight: 1.1,
    color:      href ? 'var(--action-primary)' : 'var(--text-primary)',
    textDecoration: 'none',
  }

  return (
    <div
      className="rounded-xl flex-shrink-0"
      style={{ background: 'var(--surface-1)', padding: '14px 18px', minWidth: 120 }}
    >
      <p style={{
        fontSize:      10,
        fontWeight:    700,
        letterSpacing: '0.07em',
        textTransform: 'uppercase',
        color:         'var(--text-tertiary)',
        marginBottom:  8,
        whiteSpace:    'nowrap',
      }}>
        {label}
      </p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        {icon && (
          <span style={{ display: 'flex', alignItems: 'center', marginBottom: 2 }}>
            {icon}
          </span>
        )}
        {href ? (
          <a href={href} style={valueStyle}>
            {value}
          </a>
        ) : (
          <span style={valueStyle}>{value}</span>
        )}
        {valueSuffix && (
          <span style={{
            fontFamily: 'var(--font-lora, Georgia, serif)',
            fontSize:   14,
            fontWeight: 400,
            color:      'var(--text-tertiary)',
            lineHeight: 1,
          }}>
            {valueSuffix}
          </span>
        )}
      </div>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default async function WelcomeHeader({
  firstName,
  userId,
  clubId,
}: {
  firstName: string
  userId:    string
  clubId:    string
}) {
  const supabase = await createClient()

  // Fetch club timezone so the date header shows the correct local day
  const { data: clubSettings } = await supabase
    .from('club_settings')
    .select('timezone')
    .eq('club_id', clubId)
    .single()
  const tz: string = clubSettings?.timezone || 'UTC'
  // Real submission count (active submissions only; withdrawn are excluded)
  const { count: submissionCount } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('member_id', userId)
    .eq('status', 'submitted')
  const now         = new Date()
  const greeting    = pickGreeting(now, tz)

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-4">
      <div className="flex items-center justify-between gap-6 flex-wrap sm:flex-nowrap">

        {/* ── Left: date / heading ───────────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          <p style={{
            fontSize:      11,
            fontWeight:    600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color:         'var(--text-tertiary)',
            marginBottom:  10,
          }}>
            {formatHeaderDate(new Date(), tz)}
          </p>

          <h1 style={{
            fontFamily:    'var(--font-lora, Georgia, serif)',
            fontSize:      'clamp(26px, 3.0vw, 44px)',
            fontWeight:    400,
            color:         'var(--text-primary)',
            lineHeight:    1.1,
            letterSpacing: '-0.02em',
          }}>
            {greeting}, <em style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>{firstName}</em>.
          </h1>
        </div>

        {/* ── Right: stat cards ──────────────────────────────────────────── */}
        <div className="flex gap-3 self-center flex-shrink-0">
          {/* Benchmark and POY Rank are hidden: no per-club feature flag exists yet */}
          <StatCard
            label="Submissions"
            value={String(submissionCount ?? 0)}
            href="/library?tab=submitted"
          />
        </div>

      </div>
    </div>
  )
}
