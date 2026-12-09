#!/usr/bin/env python3
"""Regenerate the downsized art variants after swapping in new full-size WebP art.
  characters/<who>/<name>.webp  (full, TV)  ->  <name>.m.webp (500px tall)  and  <name>.s.webp (240px tall)
  bg/<game>.webp                            ->  bg/thumb/<game>.webp (480x270, used by the menu cabinets)
The client picks the variant from the CSS size an image is shown at (EE.avatarSrc in public/js/common.js).
Fonts: public/fonts/*.woff are Latin subsets made with fontTools pyftsubset from the original OFL fonts.
"""
import os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
for d in ('carly', 'emily', 'sophie', 'generic', 'potato'):
    for f in sorted(os.listdir(os.path.join(A, 'characters', d))):
        if not f.endswith('.webp') or f.endswith(('.s.webp', '.m.webp')): continue
        p = os.path.join(A, 'characters', d, f); im = Image.open(p).convert('RGBA')
        for suf, h in (('.s', 240), ('.m', 500)):
            if im.height <= h: continue
            im.resize((round(im.width * h / im.height), h), Image.LANCZOS).save(p[:-5] + suf + '.webp', 'WEBP', quality=84, method=6, alpha_quality=90)
os.makedirs(os.path.join(A, 'bg', 'thumb'), exist_ok=True)
for f in os.listdir(os.path.join(A, 'bg')):
    if f.endswith('.webp'):
        Image.open(os.path.join(A, 'bg', f)).convert('RGB').resize((480, 270), Image.LANCZOS).save(os.path.join(A, 'bg', 'thumb', f), 'WEBP', quality=80, method=6)
print('done')
