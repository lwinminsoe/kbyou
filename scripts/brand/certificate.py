"""Restored digital copy of the winner certificate (deterministic, nothing redrawn).

Usage: python scripts/brand/certificate.py
Reads docs/achievements/certificate-original.webp and writes certificate-restored.png (archival) and
certificate-preview.jpg (README, 1200 px). Steps: crop to the printed frame, flatten uneven lighting
(divide by a blurred max-filter background), one gentle contrast curve on all channels, light sharpening.
Needs Pillow and NumPy.
"""
from PIL import Image, ImageFilter
import numpy as np

D = 'docs/achievements/'
im = Image.open(D + 'certificate-original.webp').convert('RGB').crop((52, 54, 1746, 1220))
a = np.asarray(im).astype(np.float32)
bg = np.asarray(im.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(40))).astype(np.float32)
x = np.clip(a / np.maximum(bg, 1) * 250.0, 0, 255) / 255.0
x = np.where(x < 0.9, (x / 0.9) ** 1.12 * 0.9, x)
out = Image.fromarray((x * 255).round().astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
out.save(D + 'certificate-restored.png', optimize=True)
out.resize((1200, round(out.height * 1200 / out.width)), Image.LANCZOS).save(
    D + 'certificate-preview.jpg', quality=88, optimize=True, progressive=True)
