"""Demo walkthrough GIF from the real screenshots in docs/screenshots (no mock-ups). Adds a caption strip per step.

Usage: python scripts/brand/demo_gif.py . <frames-dir>   (needs Pillow, fontTools, brotli)
then:  ffmpeg -framerate 1/3 -i <frames-dir>/f%d.png -filter_complex "[0:v]fps=10,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a" -loop 0 docs/brand/demo-walkthrough.gif
"""
import io, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

REPO, OUT = sys.argv[1], sys.argv[2]
SHOTS = REPO + '/docs/screenshots/'
os.makedirs(OUT, exist_ok=True)

def ttf(path, axes):
    f = instantiateVariableFont(TTFont(path), axes, inplace=False); f.flavor = None
    b = io.BytesIO(); f.save(b); b.seek(0); return b
ANU = REPO + '/node_modules/@fontsource-variable/anuphan/files/anuphan-latin-wght-normal.woff2'
font = ImageFont.truetype(ttf(ANU, {'wght': 600}), 22)
numf = ImageFont.truetype(ttf(ANU, {'wght': 700}), 18)

steps = [  # (file, crop top, caption)
    ('desktop-05-explore', 0, 'Explore activities matched to your interests and free time'),
    ('desktop-06-activity-detail', 230, 'Ask to join. The organizer reviews each request'),
    ('desktop-07-activity-organizer', 640, 'The organizer approves, and the group chat opens'),
    ('desktop-11-chats', 0, 'Private group chat, only for approved members'),
    ('desktop-10-buddies', 0, 'Buddy suggestions that show the reasons'),
    ('desktop-17-moderation', 0, 'Moderation: reports, verification and an audit log'),
]
W, H, BAR = 960, 600, 64
for i, (name, top, cap) in enumerate(steps, 1):
    im = Image.open(SHOTS + name + '.png').convert('RGB')
    im = im.crop((0, top, 1440, top + 900)).resize((W, H), Image.LANCZOS)
    frame = Image.new('RGB', (W, H + BAR), '#FFF9F2'); frame.paste(im, (0, 0))
    d = ImageDraw.Draw(frame)
    d.line([(0, H), (W, H)], fill='#EEDBCB', width=1)
    d.ellipse([24, H + 18, 52, H + 46], fill='#F45C19')
    d.text((38, H + 32), str(i), font=numf, fill='#181818', anchor='mm')
    d.text((66, H + 32), cap, font=font, fill='#181818', anchor='lm')
    frame.save(f'{OUT}/f{i}.png')
print('frames', len(steps))
