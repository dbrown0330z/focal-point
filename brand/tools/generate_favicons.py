"""Build favicon / app-icon sets from the logo marks in brand/logos.

Usage:  python3 brand/tools/generate_favicons.py <repo root>
Needs:  pip install cairosvg pillow   (run generate_logos.py first)

Writes brand/favicons/ and copies the served files into public/.
  colour set  ← focal-point-mark-multicolor-on-light.svg  (marketing, member, judge)
  admin set   ← focal-point-mark-mono-black.svg          (club admin, business admin)
Favicons use heavier strokes than the logo so they stay crisp at 16 px.
"""
import io, os, shutil, sys
import cairosvg
from PIL import Image

REPO = sys.argv[1]
LOGOS = os.path.join(REPO, 'brand', 'logos')
OUT = os.path.join(REPO, 'brand', 'favicons')
PUBLIC = os.path.join(REPO, 'public')
PAPER = (246, 241, 229)
os.makedirs(OUT, exist_ok=True)

SETS = {
    '': ('focal-point-mark-multicolor-on-light.svg', False),
    '-admin': ('focal-point-mark-mono-black.svg', True),
}

def prep(svg, stroke, white_lens):
    svg = svg.replace('stroke-width="6"', f'stroke-width="{stroke}"')
    if white_lens:  # mono mark: white lens so it reads on dark browser tabs
        svg = svg.replace('<g transform="translate(100 100)">',
                          '<g transform="translate(100 100)"><circle cx="0" cy="0" r="95" fill="#FFFFFF"/>', 1)
    return svg.replace('viewBox="0 0 200 200"', 'viewBox="-4 -4 208 208"')

def png(svg, px):
    data = cairosvg.svg2png(bytestring=svg.encode(), output_width=px, output_height=px)
    return Image.open(io.BytesIO(data)).convert('RGBA')

for suffix, (src, white_lens) in SETS.items():
    base = open(os.path.join(LOGOS, src)).read()
    small, big = prep(base, 9, white_lens), prep(base, 7, white_lens)
    open(os.path.join(OUT, f'favicon{suffix}.svg'), 'w').write(big)
    icons = [png(small, z) for z in (16, 32, 48)]
    icons[2].save(os.path.join(OUT, f'favicon{suffix}.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=icons[:2])
    png(small, 32).save(os.path.join(OUT, f'favicon{suffix}-32.png'))
    png(big, 192).save(os.path.join(OUT, f'icon{suffix}-192.png'))
    png(big, 512).save(os.path.join(OUT, f'icon{suffix}-512.png'))
    bg = (255, 255, 255) if white_lens else PAPER
    touch = Image.new('RGBA', (180, 180), bg + (255,))
    touch.alpha_composite(png(big, 140), (20, 20))
    touch.convert('RGB').save(os.path.join(OUT, f'apple-touch-icon{suffix}.png'))

served = ['favicon.ico', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
          'favicon-admin.ico', 'favicon-admin.svg', 'icon-admin-192.png', 'icon-admin-512.png', 'apple-touch-icon-admin.png']
for f in served:
    shutil.copy(os.path.join(OUT, f), os.path.join(PUBLIC, f))
shutil.copy(os.path.join(OUT, 'favicon-32.png'), os.path.join(PUBLIC, 'favicon.png'))
print('favicons written and copied to public/')
