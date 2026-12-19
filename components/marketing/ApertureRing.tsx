// Mechanical iris for the marketing hero.
//
// Each blade pivots on a pin at the rim (CSS rotate about its own origin) while
// the outer f-stop ring turns under a fixed index mark. Every blade is masked by
// the next one, so the six overlap in a true cycle the way a real diaphragm does.
// The ring clicks through f/2 → f/4 → f/8 → f/16, and the stage list below
// tints the matching step. All motion is CSS (see .mkt-iris in marketing.css)
// and stops under prefers-reduced-motion, leaving a still frame at f/4.

const BLADE_COLORS = ['#E8B14A', '#E26A3E', '#C9436F', '#7A4DAA', '#3F7FB8', '#3FA889']
const INK = '#161412'
const BLADE_POINTS = '0,0 230,0 230,-200 0,-200'

const F_STOPS = [
  { label: '2', major: true },
  { label: '2.8' },
  { label: '4', major: true },
  { label: '5.6' },
  { label: '8', major: true },
  { label: '11' },
  { label: '16', major: true },
  { label: '22' },
]

const STAGES = [
  { stop: 'f/2', label: 'Open call' },
  { stop: 'f/4', label: 'Entries in' },
  { stop: 'f/8', label: 'Judging' },
  { stop: 'f/16', label: 'Results night' },
]

function bladeTransform(i: number) {
  return i === 0 ? 'translate(0,-100)' : `rotate(${i * 60}) translate(0,-100)`
}

export function ApertureRing() {
  return (
    <div className="mkt-iris">
      <svg
        className="mkt-iris-svg"
        viewBox="-136 -142 272 278"
        role="img"
        aria-label="A camera aperture ring turning through f-stops as its six blades close"
      >
        <defs>
          <clipPath id="fp-iris-disk">
            <circle cx="0" cy="0" r="100" />
          </clipPath>
          {BLADE_COLORS.map((_, i) => (
            <mask
              key={i}
              id={`fp-iris-m${i}`}
              maskUnits="userSpaceOnUse"
              x="-140" y="-140" width="280" height="280"
            >
              <rect x="-140" y="-140" width="280" height="280" fill="#fff" />
              <g transform={bladeTransform((i + 1) % 6)}>
                <polygon className="mkt-iris-blade" points={BLADE_POINTS} fill="#000" stroke="#000" strokeWidth="4" />
              </g>
            </mask>
          ))}
        </defs>

        {/* f-stop ring — turns with the blades */}
        <g className="mkt-iris-ring">
          <circle cx="0" cy="0" r="117" fill="#ECE5D2" stroke={INK} strokeWidth="1.6" />
          <circle cx="0" cy="0" r="128" fill="none" stroke={INK} strokeWidth="1.6" />
          <circle cx="0" cy="0" r="123.5" fill="none" stroke={INK} strokeWidth="6" strokeDasharray="0.9 3.95" opacity="0.55" />
          <g fontFamily="var(--mono)" fontSize="8" fill={INK} textAnchor="middle">
            {F_STOPS.map((f, i) => (
              <text
                key={f.label}
                x="0"
                y="-105"
                transform={i === 0 ? undefined : `rotate(${i * 20})`}
                fontWeight={f.major ? 500 : 400}
              >
                {f.label}
              </text>
            ))}
          </g>
        </g>

        {/* fixed index mark */}
        <polygon points="-5,-140 5,-140 0,-131" fill="#E26A3E" />

        {/* lens opening + blades */}
        <circle cx="0" cy="0" r="100" fill="#FFFCF5" />
        <g clipPath="url(#fp-iris-disk)" stroke={INK} strokeWidth="4" strokeLinejoin="round">
          {BLADE_COLORS.map((color, i) => (
            <g key={color} mask={`url(#fp-iris-m${i})`}>
              <g transform={bladeTransform(i)}>
                <polygon className="mkt-iris-blade" points={BLADE_POINTS} fill={color} />
              </g>
            </g>
          ))}
        </g>
        <circle cx="0" cy="0" r="100" fill="none" stroke={INK} strokeWidth="7" />
      </svg>

      <ol className="mkt-iris-stages">
        {STAGES.map((s, i) => (
          <li key={s.stop} className={`mkt-iris-stage mkt-iris-s${i + 1}`}>
            <span className="mkt-iris-stop">{s.stop}</span>
            {s.label}
          </li>
        ))}
      </ol>
    </div>
  )
}
