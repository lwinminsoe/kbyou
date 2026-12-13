"""Builds docs/brand/banner.svg (animated header for the README).

Usage: python scripts/brand/banner.py .   (needs fontTools and brotli: pip install fonttools brotli)
social-preview.png is this banner at 1160 px wide, centred on a 1280x640 ivory canvas, screenshotted with Playwright once the animation has finished.
Fonts: the app's own Bricolage Grotesque + Anuphan (OFL, from node_modules), instanced and subset, embedded as WOFF2."""
import base64, io, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

REPO = sys.argv[1]
NM = REPO + '/node_modules/@fontsource-variable'

def make_font(path, axes, text):
    f = TTFont(path)
    f = instantiateVariableFont(f, axes, inplace=False)
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['kern', 'liga']
    s = subset.Subsetter(opts); s.populate(text=text); s.subset(f)
    buf = io.BytesIO(); f.flavor = 'woff2'; f.save(buf)
    measure = TTFont(io.BytesIO(buf.getvalue()))
    return base64.b64encode(buf.getvalue()).decode(), measure

def width(font, text, size):
    cmap = font.getBestCmap(); hmtx = font['hmtx']; upm = font['head'].unitsPerEm
    return sum(hmtx[cmap[ord(c)]][0] for c in text) * size / upm

POSTER = 'KBYOU'
TAG = 'Keep Bonding With You'
BODY1 = 'Find campus activities, ask to join,'
BODY2 = 'and meet the people who are going.'
CHIP1 = 'First Prize, KBU Hackathon 2026'
CHIP2 = 'Team Projector X  ·  Kasem Bundit University'

poster_b64, poster = make_font(NM + '/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2',
                               {'wght': 800, 'wdth': 75, 'opsz': 96}, POSTER + TAG)
tag_b64, tagf = make_font(NM + '/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2',
                          {'wght': 700, 'wdth': 86, 'opsz': 48}, TAG)
body_b64, body = make_font(NM + '/anuphan/files/anuphan-latin-wght-normal.woff2', {'wght': 500}, BODY1 + BODY2 + CHIP1 + CHIP2)
bodyb_b64, bodyb = make_font(NM + '/anuphan/files/anuphan-latin-wght-normal.woff2', {'wght': 650}, CHIP1 + CHIP2)

W, H = 1280, 440
chip1_w = width(bodyb, CHIP1, 17) + 44

# Network on the right: two small groups that meet in the middle (the "join").
nodes = [
    (842, 120, 7, 'ink'), (930, 88, 5, 'peach'), (905, 190, 9, 'brand'), (820, 250, 5, 'peach'), (880, 318, 6, 'ink'),
    (1010, 230, 13, 'brand'),
    (1100, 140, 6, 'ink'), (1170, 210, 5, 'peach'), (1120, 300, 9, 'brand'), (1196, 342, 5, 'ink'), (1080, 372, 5, 'peach'),
]
edges = [(0, 2), (1, 2), (2, 3), (3, 4), (2, 5), (4, 5), (5, 6), (5, 8), (6, 7), (7, 8), (8, 9), (8, 10), (0, 1)]
fill = {'ink': '#181818', 'peach': '#FFDCC6', 'brand': '#F45C19'}

lines = []
for i, (a, b) in enumerate(edges):
    x1, y1 = nodes[a][:2]; x2, y2 = nodes[b][:2]
    L = round(((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5) + 2
    lines.append(f'<line class="edge" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" style="--len:{L};animation-delay:{0.9 + i * 0.09:.2f}s" stroke-dasharray="{L}"/>')
dots = []
for i, (x, y, r, c) in enumerate(nodes):
    stroke = ' stroke="#E8C9B3" stroke-width="1.5"' if c == 'peach' else ''
    dots.append(f'<circle class="node" cx="{x}" cy="{y}" r="{r}" fill="{fill[c]}"{stroke} style="animation-delay:{0.7 + i * 0.07:.2f}s;transform-origin:{x}px {y}px"/>')
pulses = ''.join(f'<circle class="pulse" cx="{nodes[i][0]}" cy="{nodes[i][1]}" r="{nodes[i][2]}" style="animation-delay:{d}s;transform-origin:{nodes[i][0]}px {nodes[i][1]}px"/>'
                 for i, d in ((5, 2.6), (2, 4.1), (8, 5.6)))

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="t d">
<title id="t">KBYOU, Keep Bonding With You</title>
<desc id="d">KBYOU by Team Projector X. First Prize, KBU Hackathon 2026, Kasem Bundit University. Two half-suns join next to a small network of people connecting.</desc>
<style>
@font-face{{font-family:P;src:url(data:font/woff2;base64,{poster_b64}) format("woff2")}}
@font-face{{font-family:T;src:url(data:font/woff2;base64,{tag_b64}) format("woff2")}}
@font-face{{font-family:B;src:url(data:font/woff2;base64,{body_b64}) format("woff2")}}
@font-face{{font-family:BB;src:url(data:font/woff2;base64,{bodyb_b64}) format("woff2")}}
.poster{{font-family:P,sans-serif;font-size:150px;fill:#181818;letter-spacing:-2px}}
.tag{{font-family:T,sans-serif;font-size:34px;fill:#181818}}
.body{{font-family:B,sans-serif;font-size:21px;fill:#4A3F38}}
.chip{{font-family:BB,sans-serif;font-size:17px;fill:#181818}}
.meta{{font-family:B,sans-serif;font-size:16px;fill:#64574E}}
.edge{{stroke:#181818;stroke-opacity:.22;stroke-width:1.6;stroke-linecap:round;animation:draw 1.1s cubic-bezier(.16,1,.3,1) both}}
.node{{animation:pop .6s cubic-bezier(.16,1,.3,1) both}}
.pulse{{fill:none;stroke:#F45C19;stroke-width:2;opacity:0;animation:pulse 7.5s ease-out infinite}}
.sunL{{animation:inL 1.2s cubic-bezier(.16,1,.3,1) .15s both}}
.sunR{{animation:inR 1.2s cubic-bezier(.16,1,.3,1) .15s both}}
.rise{{animation:rise .9s cubic-bezier(.16,1,.3,1) both}}
@keyframes draw{{from{{stroke-dashoffset:var(--len)}}to{{stroke-dashoffset:0}}}}
@keyframes pop{{from{{opacity:0;transform:scale(.3)}}to{{opacity:1;transform:scale(1)}}}}
@keyframes pulse{{0%{{opacity:.55;transform:scale(1)}}22%{{opacity:0;transform:scale(3.2)}}100%{{opacity:0;transform:scale(3.2)}}}}
@keyframes inL{{from{{transform:translateX(-26px)}}to{{transform:none}}}}
@keyframes inR{{from{{transform:translateX(26px)}}to{{transform:none}}}}
@keyframes rise{{from{{opacity:0;transform:translateY(10px)}}to{{opacity:1;transform:none}}}}
@media (prefers-reduced-motion:reduce){{*{{animation:none!important}}.pulse{{display:none}}}}
</style>
<rect width="{W}" height="{H}" fill="#FFF9F2"/>
<rect x="0.5" y="0.5" width="{W-1}" height="{H-1}" rx="24" fill="none" stroke="#EEDBCB"/>
<g transform="translate(72 78) scale(2.6)">
  <path class="sunL" d="M16 2 A14 14 0 0 0 16 30 Z" fill="#F45C19"/>
  <path class="sunR" d="M16 2 A14 14 0 0 1 16 30 Z" fill="#181818"/>
</g>
<text class="poster rise" x="168" y="166" style="animation-delay:.35s">{POSTER}</text>
<text class="tag rise" x="74" y="228" style="animation-delay:.5s">{TAG}</text>
<text class="body rise" x="74" y="270" style="animation-delay:.62s">{BODY1}</text>
<text class="body rise" x="74" y="298" style="animation-delay:.62s">{BODY2}</text>
<g class="rise" style="animation-delay:.8s">
  <rect x="74" y="330" width="{chip1_w:.0f}" height="38" rx="19" fill="#F45C19"/>
  <text class="chip" x="96" y="355">{CHIP1}</text>
  <text class="meta" x="74" y="398">{CHIP2}</text>
</g>
<g>{''.join(lines)}</g>
<g>{''.join(dots)}{pulses}</g>
</svg>'''

open(REPO + '/docs/brand/banner.svg', 'w', encoding='utf-8').write(svg)
print('banner bytes', len(svg.encode()))
