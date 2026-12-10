# Genera los PNG del icono (mismo dibujo que app/icons/icon.svg) con Pillow: dibuja a 4x y reduce.
# Uso: python3 content/scripts/icons.py app/icons
import sys
from PIL import Image, ImageDraw

TEAL, IVORY, SAFF = (15, 82, 87), (251, 247, 240), (242, 165, 65)


def draw(size, maskable=False):
    S = size * 4
    k = S / 64
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    off = 0
    if maskable:
        d.rectangle([0, 0, S, S], fill=TEAL)
        k = k * 0.72
        off = (S - 64 * k) / 2
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=14 * k, fill=TEAL)
    P = lambda x, y: (off + x * k, off + y * k)
    w = lambda v: max(1, int(v * k))
    d.arc([*P(14, 10), *P(50, 46)], 180, 360, fill=IVORY, width=w(5))
    d.line([P(14, 28), P(14, 50)], fill=IVORY, width=w(5))
    d.line([P(50, 28), P(50, 50)], fill=IVORY, width=w(5))
    d.line([P(23, 33), P(30, 40), P(42, 26)], fill=SAFF, width=w(6), joint='curve')
    for x, y in ((23, 33), (42, 26)):
        d.ellipse([*P(x - 3, y - 3), *P(x + 3, y + 3)], fill=SAFF)
    d.line([P(10, 52), P(54, 52)], fill=SAFF, width=w(4))
    return im.resize((size, size), Image.LANCZOS)


out = sys.argv[1]
draw(192).save(f'{out}/icon-192.png')
draw(512).save(f'{out}/icon-512.png')
draw(512, True).save(f'{out}/icon-maskable-512.png')
draw(180).save(f'{out}/apple-touch-icon.png')
