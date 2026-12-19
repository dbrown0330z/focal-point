"""Generate Focal Point logo files from the master geometry and colours.

Usage:  python3 brand/tools/generate_logos.py <repo root> [path/to/SpaceGrotesk[wght].ttf]
Needs:  pip install fonttools uharfbuzz cairosvg pillow
Font:   https://github.com/google/fonts/tree/main/ofl/spacegrotesk (OFL)


Outputs logo SVG/PNGs into brand/logos and a React component with outlined
wordmark paths into components/brand/BrandLockup.tsx.
"""
import io, os, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import cairosvg
from PIL import Image

REPO = sys.argv[1]
FONT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(REPO, 'brand', 'tools', 'SpaceGrotesk[wght].ttf')
OUT = os.path.join(REPO, 'brand', 'logos')
os.makedirs(OUT, exist_ok=True)

# ── brand master colours (BRAND.md §4: one blade palette everywhere) ──
INK = '#161412'
PAPER = '#F6F1E5'
AMBER = '#E8B14A'
DOT_MULTI = '#E26A3E'
BLADES = ['#E8B14A', '#E26A3E', '#C9436F', '#7A4DAA', '#3F7FB8', '#3FA889']

# ── wordmark outlines: Space Grotesk 600, 92px, tracking -3.5, baseline 132, x 232 ──
inst = instancer.instantiateVariableFont(TTFont(FONT), {'wght': 600})
buf = io.BytesIO(); inst.save(buf); data = buf.getvalue()
face = hb.Face(data); hbfont = hb.Font(face)
upem = face.upem
font = TTFont(io.BytesIO(data)); gs = font.getGlyphSet(); order = font.getGlyphOrder()
SIZE, TRACK, X0, BASE = 92, -3.5, 232, 132
scale = SIZE / upem

def shape(text):
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    hb.shape(hbfont, b, {'kern': True, 'liga': True})
    return b.glyph_infos, b.glyph_positions

def outline(text, x):
    """Return (path d, advance end x) for text starting at pen x."""
    infos, poss = shape(text)
    ds = []
    for info, pos in zip(infos, poss):
        name = order[info.codepoint]
        pen = SVGPathPen(gs)
        tpen = TransformPen(pen, (scale, 0, 0, -scale, x + pos.x_offset * scale, BASE - pos.y_offset * scale))
        gs[name].draw(tpen)
        d = pen.getCommands()
        if d: ds.append(d)
        x += pos.x_advance * scale + TRACK
    return ' '.join(ds), x

def r(d):
    # round coordinates to 2dp to keep files small
    import re
    return re.sub(r'-?\d+\.\d+', lambda m: f'{float(m.group()):.2f}'.rstrip('0').rstrip('.'), d)

d_focal, x = outline('Focal', X0)
d_dot, x = outline('.', x)
d_point, x_end = outline('Point', x)
d_focal, d_dot, d_point = r(d_focal), r(d_dot), r(d_point)
WORD_W = x_end - TRACK  # visual right edge approx
VB_W = int(round(x_end + 8))
print('lockup width', VB_W)

# ── mark geometry (identical to the existing logo files) ──
BLADE_D = [
    'M 92 0 L 15 25.981 L -15 25.981 L 46 79.674 A 92 92 0 0 0 92 0 Z',
    'M 46 79.674 L -15 25.981 L -30 0 L -46 79.674 A 92 92 0 0 0 46 79.674 Z',
    'M -46 79.674 L -30 0 L -15 -25.981 L -92 0 A 92 92 0 0 0 -46 79.674 Z',
    'M -92 0 L -15 -25.981 L 15 -25.981 L -46 -79.674 A 92 92 0 0 0 -92 0 Z',
    'M -46 -79.674 L 15 -25.981 L 30 0 L 46 -79.674 A 92 92 0 0 0 -46 -79.674 Z',
    'M 46 -79.674 L 30 0 L 15 25.981 L 92 0 A 92 92 0 0 0 46 -79.674 Z',
]
CHORDS = [(92, 0, 15, 25.981), (46, 79.674, -15, 25.981), (-46, 79.674, -30, 0),
          (-92, 0, -15, -25.981), (-46, -79.674, 15, -25.981), (46, -79.674, 30, 0)]
HEX = '30,0 15,25.981 -15,25.981 -30,0 -15,-25.981 15,-25.981'

def mark(style, ink):
    """style: multicolor | outline | mono"""
    parts = []
    if style == 'multicolor':
        parts += [f'<path d="{d}" fill="{c}"/>' for d, c in zip(BLADE_D, BLADES)]
    parts.append(f'<circle cx="0" cy="0" r="95" fill="none" stroke="{ink}" stroke-width="6"/>')
    parts += [f'<line x1="{a}" y1="{b}" x2="{c}" y2="{d}" stroke="{ink}" stroke-width="6" stroke-linecap="round"/>' for a, b, c, d in CHORDS]
    hex_fill = {'multicolor': PAPER, 'outline': AMBER, 'mono': 'none'}[style]
    parts.append(f'<polygon points="{HEX}" fill="{hex_fill}" stroke="{ink}" stroke-width="6" stroke-linejoin="round"/>')
    return ''.join(parts)

def wordmark(ink, dot):
    return (f'<path d="{d_focal}" fill="{ink}"/>'
            f'<path d="{d_dot}" fill="{dot}"/>'
            f'<path d="{d_point}" fill="{ink}"/>')

def svg(w, h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<title>{title}</title>{body}</svg>\n')

VARIANTS = {
    # name: (mark style, ink, dot colour, background for preview)
    'multicolor-on-light': ('multicolor', INK, DOT_MULTI),
    'multicolor-on-dark':  ('multicolor', PAPER, DOT_MULTI),
    'outline-on-light':    ('outline', INK, AMBER),
    'outline-on-dark':     ('outline', PAPER, AMBER),
    'mono-black':          ('mono', INK, INK),
    'mono-white':          ('mono', '#FFFFFF', '#FFFFFF'),
}

written = []
for name, (style, ink, dot) in VARIANTS.items():
    m = f'<g transform="translate(100 100)">{mark(style, ink)}</g>'
    files = {
        f'focal-point-lockup-{name}.svg': svg(VB_W, 200, m + wordmark(ink, dot), f'Focal.Point lockup, {name}'),
        f'focal-point-mark-{name}.svg': svg(200, 200, m, f'Focal Point aperture mark, {name}'),
        f'focal-point-wordmark-{name}.svg': svg(VB_W - 216, 200, f'<g transform="translate(-216 0)">{wordmark(ink, dot)}</g>', f'Focal.Point wordmark, {name}'),
    }
    for fn, content in files.items():
        p = os.path.join(OUT, fn)
        open(p, 'w').write(content); written.append(p)
        png_w = {'lockup': 1600, 'mark': 1024, 'wordmark': 1400}[fn.split('-')[2]]
        cairosvg.svg2png(bytestring=content.encode(), write_to=p[:-4] + '.png', output_width=png_w)

# ── React component with the same geometry ──
tsx = f"""// Focal.Point logo for use inside the app.
// Generated by brand/tools/generate_logos.py (see brand/BRAND.md). The wordmark is
// outlined Space Grotesk 600, so it renders the same without the font loaded.

const INK = '{INK}'
const PAPER = '{PAPER}'
const AMBER = '{AMBER}'
const DOT_MULTI = '{DOT_MULTI}'
const BLADES = {BLADES!r}
const BLADE_D = {BLADE_D!r}
const CHORDS: [number, number, number, number][] = {[list(c) for c in CHORDS]!r}
const HEX = '{HEX}'
const WORD_FOCAL = '{d_focal}'
const WORD_DOT = '{d_dot}'
const WORD_POINT = '{d_point}'

export type BrandStyle = 'multicolor' | 'outline' | 'mono'
// 'auto' draws the ink in currentColor, so the logo follows the page's text colour (light/dark mode).
export type BrandSurface = 'light' | 'dark' | 'auto'

function Mark({{ style, ink }}: {{ style: BrandStyle; ink: string }}) {{
  const hexFill = style === 'multicolor' ? PAPER : style === 'outline' ? AMBER : 'none'
  return (
    <g transform="translate(100 100)">
      {{style === 'multicolor' && BLADE_D.map((d, i) => <path key={{i}} d={{d}} fill={{BLADES[i]}} />)}}
      <circle cx="0" cy="0" r="95" fill="none" stroke={{ink}} strokeWidth="6" />
      {{CHORDS.map(([x1, y1, x2, y2], i) => (
        <line key={{i}} x1={{x1}} y1={{y1}} x2={{x2}} y2={{y2}} stroke={{ink}} strokeWidth="6" strokeLinecap="round" />
      ))}}
      <polygon points={{HEX}} fill={{hexFill}} stroke={{ink}} strokeWidth="6" strokeLinejoin="round" />
    </g>
  )
}}

/** Aperture mark + Focal.Point wordmark. `height` sets the rendered size. */
export function BrandLockup({{
  height = 40,
  style = 'multicolor',
  surface = 'light',
  title = 'Focal Point',
}}: {{
  height?: number
  style?: BrandStyle
  surface?: BrandSurface
  title?: string
}}) {{
  const ink = surface === 'dark' ? PAPER : surface === 'auto' ? 'currentColor' : INK
  const dot = style === 'multicolor' ? DOT_MULTI : style === 'outline' ? AMBER : ink
  return (
    <svg
      viewBox="0 0 {VB_W} 200"
      height={{height}}
      width={{(height * {VB_W}) / 200}}
      role={{title ? 'img' : undefined}}
      aria-label={{title || undefined}}
      aria-hidden={{title ? undefined : true}}
      style={{{{ display: 'block' }}}}
    >
      <Mark style={{style}} ink={{ink}} />
      <path d={{WORD_FOCAL}} fill={{ink}} />
      <path d={{WORD_DOT}} fill={{dot}} />
      <path d={{WORD_POINT}} fill={{ink}} />
    </svg>
  )
}}

/** Aperture mark on its own. Pass title="" when it's decorative. */
export function BrandMark({{
  size = 40,
  style = 'multicolor',
  surface = 'light',
  title = 'Focal Point',
}}: {{
  size?: number
  style?: BrandStyle
  surface?: BrandSurface
  title?: string
}}) {{
  const ink = surface === 'dark' ? PAPER : surface === 'auto' ? 'currentColor' : INK
  return (
    <svg viewBox="0 0 200 200" width={{size}} height={{size}} role={{title ? 'img' : undefined}} aria-label={{title || undefined}} aria-hidden={{title ? undefined : true}} style={{{{ display: 'block' }}}}>
      <Mark style={{style}} ink={{ink}} />
    </svg>
  )
}}
"""
tsx = tsx.replace("['", "[\n  '").replace("']", "',\n]").replace("', '", "',\n  '")
os.makedirs(os.path.join(REPO, 'components', 'brand'), exist_ok=True)
open(os.path.join(REPO, 'components', 'brand', 'BrandLockup.tsx'), 'w').write(tsx)
print('wrote', len(written), 'svgs')
