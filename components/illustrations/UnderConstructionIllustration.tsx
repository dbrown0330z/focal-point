/**
 * Under-construction illustration: a crane lowers a photo into a half-built page.
 * Used on the club coming-soon page. Ink follows --text-primary, so it adapts to light/dark.
 */
export default function UnderConstructionIllustration({ width = 320 }: { width?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 220"
      width={width}
      height={Math.round((width * 220) / 360)}
      aria-hidden="true"
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <style>{`
        .uc-sk    { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; stroke-linejoin: round; }
        .uc-sk2   { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; stroke-linejoin: round; opacity: .5; }
        .uc-skd   { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 4 5; opacity: .55; }
        .uc-hatch { stroke: var(--text-primary, #1a1a1a); fill: none; stroke-linecap: round; opacity: .16; }
        .uc-f     { fill: var(--text-primary, #1a1a1a); fill-opacity: .07; }
        .uc-f2    { fill: var(--text-primary, #1a1a1a); fill-opacity: .16; }
        .uc-f3    { fill: var(--text-primary, #1a1a1a); fill-opacity: .3; }
        .uc-fi    { fill: var(--text-primary, #1a1a1a); stroke: none; }
        .uc-spk   { stroke: var(--text-primary, #1a1a1a); fill: var(--text-primary, #1a1a1a); fill-opacity: .18; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.3; }
      `}</style>
      <defs>
        <path id="uc-sp" d="M0,-8 Q1,-1 8,0 Q1,1 0,8 Q-1,1 -8,0 Q-1,-1 0,-8 Z" />
      </defs>

      {/* ground */}
      <path d="M14,200 Q120,197 200,201 T350,198" className="uc-sk" strokeWidth="1.6" opacity=".45"/>

      {/* ═══ CRANE ═══ */}
      {/* tower */}
      <path className="uc-sk" strokeWidth="2" d="M36,200 L36,24 M56,200 L56,24"/>
      <path className="uc-sk2" strokeWidth="1.1" d="M37.5,200 L37.5,24 M57.5,200 L57.5,24"/>
      <polyline className="uc-sk2" strokeWidth="1.3" points="36,200 56,180 36,160 56,140 36,120 56,100 36,80 56,60 36,42"/>
      <polyline className="uc-sk2" strokeWidth="1.3" points="56,200 36,180 56,160 36,140 56,120 36,100 56,80 36,60 56,42"/>
      <path className="uc-sk" strokeWidth="2.4" d="M24,200 L68,200"/>
      {/* jib */}
      <path className="uc-sk" strokeWidth="2" d="M18,16 L300,16 M18,24 L300,24"/>
      <path className="uc-sk2" strokeWidth="1.2" d="M60,16 L60,24 M78,16 L78,24 M96,16 L96,24 M114,16 L114,24 M132,16 L132,24 M150,16 L150,24 M168,16 L168,24 M186,16 L186,24 M204,16 L204,24 M222,16 L222,24 M240,16 L240,24 M258,16 L258,24 M276,16 L276,24 M294,16 L294,24"/>
      <path className="uc-sk" strokeWidth="1.6" d="M46,3 L46,16 M46,3 L300,16 M46,3 L16,16"/>
      <rect className="uc-sk uc-f2" x="14" y="24" width="20" height="16" rx="2" strokeWidth="1.6"/>
      <path className="uc-hatch" strokeWidth="1.4" d="M18,38 L24,26 M24,38 L30,26"/>
      {/* trolley + cable + hook */}
      <rect className="uc-sk uc-f2" x="268" y="24" width="12" height="6" rx="1" strokeWidth="1.4"/>
      <path className="uc-sk" strokeWidth="1.6" d="M274,30 L274,46"/>

      {/* ═══ BUNTING ═══ */}
      <path className="uc-sk" strokeWidth="1.5" d="M66,26 Q140,62 214,30"/>
      <path className="uc-sk uc-f2" strokeWidth="1.2" d="M78,33 L90,33 L84,47 Z"/>
      <path className="uc-sk" strokeWidth="1.2" d="M101,40 L113,40 L107,54 Z"/>
      <path className="uc-sk uc-f2" strokeWidth="1.2" d="M125,44 L137,44 L131,58 Z"/>
      <path className="uc-sk" strokeWidth="1.2" d="M149,44 L161,44 L155,58 Z"/>
      <path className="uc-sk uc-f2" strokeWidth="1.2" d="M172,41 L184,41 L178,55 Z"/>
      <path className="uc-sk" strokeWidth="1.2" d="M193,35 L205,35 L199,49 Z"/>

      {/* ═══ BROWSER WINDOW ═══ */}
      <rect className="uc-sk uc-f" x="84" y="108" width="248" height="90" rx="7" strokeWidth="2.2"/>
      <rect className="uc-sk2" x="85.5" y="109.5" width="246" height="89" rx="7" strokeWidth="1.1"/>
      <path className="uc-sk" strokeWidth="1.6" d="M84,122 L332,122"/>
      <circle className="uc-sk" cx="96" cy="115" r="2.4" strokeWidth="1.3"/>
      <circle className="uc-sk" cx="106" cy="115" r="2.4" strokeWidth="1.3"/>
      <circle className="uc-sk" cx="116" cy="115" r="2.4" strokeWidth="1.3"/>
      <rect className="uc-sk uc-f" x="128" y="111" width="132" height="8" rx="4" strokeWidth="1.3"/>
      {/* finished hero photo (left) */}
      <rect className="uc-sk" x="94" y="130" width="74" height="48" rx="3" strokeWidth="1.8"/>
      <rect className="uc-sk2" x="95.5" y="131.5" width="72" height="47" rx="3" strokeWidth="1"/>
      <path className="uc-sk uc-f" strokeWidth="1.3" d="M96,176 L112,148 L124,160 L142,138 L166,176 Z"/>
      <circle className="uc-sk" cx="108" cy="141" r="5" strokeWidth="1.3"/>
      <path className="uc-sk" strokeWidth="1.6" d="M94,187 L150,187" opacity=".5"/>
      {/* text column */}
      <path className="uc-sk" strokeWidth="1.8" d="M178,136 L216,136" opacity=".55"/>
      <path className="uc-sk" strokeWidth="1.4" d="M178,145 L212,145 M178,153 L206,153" opacity=".35"/>
      <rect className="uc-sk uc-f" x="178" y="162" width="34" height="12" rx="6" strokeWidth="1.4"/>
      {/* empty slot (dashed) */}
      <rect className="uc-skd" x="226" y="130" width="96" height="48" rx="3" strokeWidth="1.6"/>
      <path className="uc-skd" strokeWidth="1.3" d="M236,170 L252,150 L262,160 L276,144 L312,170"/>
      <path className="uc-skd" strokeWidth="1.3" d="M230,187 L290,187"/>

      {/* ═══ HANGING PHOTO ═══ */}
      <g transform="translate(274,78) rotate(-6)">
        <circle className="uc-sk" cx="0" cy="-31" r="3" strokeWidth="1.5"/>
        <path className="uc-sk" strokeWidth="1.5" d="M0,-28 L-24,-16 M0,-28 L24,-16"/>
        <rect className="uc-sk uc-f" x="-24" y="-16" width="48" height="32" rx="3" strokeWidth="2"/>
        <rect className="uc-sk2" x="-22.5" y="-14.5" width="45" height="29" rx="3" strokeWidth="1"/>
        <rect className="uc-sk" x="-19" y="-11" width="38" height="22" strokeWidth="1.1"/>
        <path className="uc-sk uc-f2" strokeWidth="1.1" d="M-19,11 L-8,-3 L0,4 L8,-6 L19,11 Z"/>
        <circle className="uc-sk" cx="-11" cy="-5" r="3.2" strokeWidth="1.1"/>
      </g>
      {/* sway marks + drop arrow */}
      <path className="uc-sk" strokeWidth="1.4" opacity=".4" d="M240,66 Q236,78 240,90 M234,70 Q230,78 234,86"/>
      <path className="uc-skd" strokeWidth="1.5" d="M274,100 L274,122"/>
      <path className="uc-sk" strokeWidth="1.8" d="M268,117 L274,125 L280,117"/>

      {/* ═══ SPARKLES ═══ */}
      <use href="#uc-sp" className="uc-spk" transform="translate(322,62) scale(1.3)"/>
      <use href="#uc-sp" className="uc-spk" transform="translate(222,70) scale(.9)"/>
      <use href="#uc-sp" className="uc-spk" transform="translate(346,106) scale(.8)"/>
      <use href="#uc-sp" className="uc-spk" transform="translate(18,92) scale(.8)"/>
      <use href="#uc-sp" className="uc-spk" transform="translate(236,98) scale(.6)"/>
      <circle className="uc-fi" cx="304" cy="96" r="2" opacity=".3"/>
      <circle className="uc-fi" cx="340" cy="40" r="2.2" opacity=".3"/>
      <circle className="uc-fi" cx="150" cy="86" r="1.8" opacity=".25"/>
      <path className="uc-sk" d="M312,36 q4,-5 8,0 t8,0" strokeWidth="1.3" opacity=".45"/>
    </svg>
  )
}
