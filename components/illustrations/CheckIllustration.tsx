/** A hand-written bank check with a pen. Same ink-line style as the other illustrations, blue signature. */
export default function CheckIllustration({ width = 160 }: { width?: number }) {
  const height = Math.round(width * (90 / 160))
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 160 90" aria-hidden="true">
      <style>{`
        .ck-root { --ink-light: color-mix(in srgb, var(--text-primary, #1a1a1a) 25%, transparent); }
        .ck-sk { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; stroke-linejoin: round; }
        .ck-blue { stroke: #1A6FC4; fill: none; stroke-linecap: round; stroke-linejoin: round; }
      `}</style>
      <g transform="translate(80, 46)" className="ck-root">
        <g className="ck-sk" transform="rotate(-3)">
          <rect x="-62" y="-30" width="124" height="60" rx="5" strokeWidth="2"/>
          <rect x="-62" y="-30" width="124" height="60" rx="5" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          {/* Date, payee and amount lines */}
          <path d="M26,-20 L52,-20" strokeWidth="1.2" opacity="0.5"/>
          <path d="M-52,-8 L10,-8" strokeWidth="1.2" opacity="0.5"/>
          <rect x="20" y="-14" width="32" height="12" rx="2" strokeWidth="1.2" opacity="0.5"/>
          <path d="M-52,4 L10,4" strokeWidth="1.2" opacity="0.5"/>
          {/* Routing numbers */}
          <path d="M-52,22 L-20,22 M-14,22 L10,22" strokeWidth="1.6" opacity="0.4"/>
        </g>
        <g className="ck-blue" transform="rotate(-3)">
          {/* Signature */}
          <path d="M16,18 C20,10 24,24 28,16 C32,10 34,22 40,16 C44,12 46,18 50,15" strokeWidth="2"/>
        </g>
        {/* Pen */}
        <g className="ck-sk" transform="rotate(35 62 24)">
          <path d="M58,14 L66,14 L66,40 L62,46 L58,40 Z" strokeWidth="2" fill="var(--surface-2, #fff)"/>
        </g>
      </g>
    </svg>
  )
}
