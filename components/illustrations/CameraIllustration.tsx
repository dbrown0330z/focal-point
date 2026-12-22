/** A friendly camera with a few sparkles. Same ink-line style as the other illustrations, with a blue lens. */
export default function CameraIllustration({ width = 200 }: { width?: number }) {
  const height = Math.round(width * (110 / 200))
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 200 110" aria-hidden="true">
      <style>{`
        .ci-root { --ink-light: color-mix(in srgb, var(--text-primary, #1a1a1a) 25%, transparent); }
        .ci-sk { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; stroke-linejoin: round; }
        .ci-blue { stroke: #1A6FC4; fill: none; stroke-linecap: round; stroke-linejoin: round; }
      `}</style>
      <g transform="translate(100, 58)" className="ci-root">
        <g className="ci-sk" transform="rotate(-3)">
          {/* Viewfinder bump and shutter button */}
          <path d="M-22,-32 L-16,-44 L16,-44 L22,-32" strokeWidth="2"/>
          <path d="M-22,-32 L-16,-44 L16,-44 L22,-32" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <path d="M-52,-34 L-34,-34" strokeWidth="2"/>
          {/* Body */}
          <rect x="-62" y="-34" width="124" height="76" rx="12" strokeWidth="2"/>
          <rect x="-62" y="-34" width="124" height="76" rx="12" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          {/* Flash window and grip line */}
          <rect x="34" y="-24" width="16" height="9" rx="3" strokeWidth="1.2" opacity="0.5"/>
          <path d="M-62,18 L62,18" strokeWidth="1" opacity="0.25"/>
          {/* Lens */}
          <circle cx="0" cy="4" r="28" strokeWidth="2"/>
          <circle cx="0" cy="4" r="28" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <circle cx="0" cy="4" r="19" strokeWidth="1.2" opacity="0.5"/>
        </g>
        <g className="ci-blue" transform="rotate(-3)">
          <circle cx="0" cy="4" r="11" strokeWidth="2.4"/>
          <path d="M-5,0 C-4,-3 -1,-5 2,-5" strokeWidth="2" opacity="0.8"/>
        </g>
        {/* Sparkles */}
        <g className="ci-blue" strokeWidth="2">
          <path d="M-84,-26 L-84,-14 M-90,-20 L-78,-20"/>
          <path d="M82,-38 L82,-30 M78,-34 L86,-34" opacity="0.7"/>
          <path d="M86,26 L86,36 M81,31 L91,31"/>
        </g>
      </g>
    </svg>
  )
}
