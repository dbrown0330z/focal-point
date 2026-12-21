/** A small group of club members, one with a camera. Same ink-line style as the other member-portal illustrations. */
export default function PeopleIllustration({ width = 240 }: { width?: number }) {
  const height = Math.round(width * (110 / 240))
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 240 110" aria-hidden="true">
      <style>{`
        .pi-root { --ink-light: color-mix(in srgb, var(--text-primary, #1a1a1a) 25%, transparent); }
        .pi-sk { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; stroke-linejoin: round; }
      `}</style>
      <g transform="translate(120, 100)" className="pi-root pi-sk">

        {/* Left person, with a camera */}
        <g transform="rotate(-2, -62, 0)">
          <circle cx="-62" cy="-52" r="12" strokeWidth="2"/>
          <circle cx="-62" cy="-52" r="12" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <path d="M-88,0 C-88,-22 -78,-34 -62,-34 C-46,-34 -36,-22 -36,0" strokeWidth="2"/>
          <path d="M-88,0 C-88,-22 -78,-34 -62,-34 C-46,-34 -36,-22 -36,0" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <rect x="-72" y="-22" width="20" height="13" rx="2" strokeWidth="1.4" opacity="0.6"/>
          <circle cx="-62" cy="-15.5" r="3.5" strokeWidth="1.2" opacity="0.5"/>
          <path d="M-66,-22 L-64,-25 L-60,-25 L-58,-22" strokeWidth="1.2" opacity="0.5"/>
        </g>

        {/* Centre person, slightly taller */}
        <g transform="rotate(1, 0, 0)">
          <circle cx="0" cy="-64" r="14" strokeWidth="2"/>
          <circle cx="0" cy="-64" r="14" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <path d="M-30,0 C-30,-26 -18,-42 0,-42 C18,-42 30,-26 30,0" strokeWidth="2"/>
          <path d="M-30,0 C-30,-26 -18,-42 0,-42 C18,-42 30,-26 30,0" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <path d="M-5,-60 C-2,-57 2,-57 5,-60" strokeWidth="1.2" opacity="0.5"/>
        </g>

        {/* Right person */}
        <g transform="rotate(-1.5, 62, 0)">
          <circle cx="62" cy="-50" r="11" strokeWidth="2"/>
          <circle cx="62" cy="-50" r="11" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <path d="M37,0 C37,-20 47,-32 62,-32 C77,-32 87,-20 87,0" strokeWidth="2"/>
          <path d="M37,0 C37,-20 47,-32 62,-32 C77,-32 87,-20 87,0" strokeWidth="0.5" stroke="var(--ink-light)" transform="translate(1,1)"/>
          <path d="M57,-47 C60,-44 64,-44 67,-47" strokeWidth="1.2" opacity="0.5"/>
        </g>

      </g>
    </svg>
  )
}
