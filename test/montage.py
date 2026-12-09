import sys
from PIL import Image, ImageDraw
# usage: montage.py out.png cols width img1 img2 ...
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
import os
sys.argv = sys.argv[:4] + [p for p in sys.argv[4:] if os.path.exists(p)]
ims = [Image.open(p).convert('RGB') for p in sys.argv[4:]]
th = [int(im.height * w / im.width) for im in ims]
rows = (len(ims) + cols - 1) // cols
rh = [max(th[r*cols:(r+1)*cols]) for r in range(rows)]
M = Image.new('RGB', (cols * w, sum(rh) + 0), (20, 20, 20))
y = 0; d = ImageDraw.Draw(M)
for r in range(rows):
    for c in range(cols):
        i = r * cols + c
        if i >= len(ims): break
        M.paste(ims[i].resize((w, th[i])), (c * w, y))
        d.text((c * w + 6, y + 4), sys.argv[4 + i].split('/')[-1], fill=(255, 255, 0))
    y += rh[r]
M.save(out)
