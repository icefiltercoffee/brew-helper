"""Writes assets/background/motion-mask.png: where the still is allowed to move.
R = sea of clouds, G = sky clouds, B = grasses.
All coordinates are in the 1672x941 original. Run after replacing the background art."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DIR = Path(__file__).resolve().parent.parent / 'assets' / 'background'
SIZE = (1672, 941)
art = Image.open(DIR / 'brew-helper-desktop-4k.webp').convert('RGB').resize(SIZE, Image.LANCZOS)
luma = art.convert('L')


def area(*polygons, holes=()):
    mask = Image.new('L', SIZE, 0)
    draw = ImageDraw.Draw(mask)
    for p in polygons:
        draw.polygon(p, fill=255)
    for p in holes:
        draw.polygon(p, fill=0)
    return mask


def gate(low, high):
    return luma.point(lambda v: max(0, min(255, int((v - low) * 255 / (high - low)))))


# Clouds below the horizon: bright, hazy pixels only, so peaks, rocks and tables hold still.
mist = area([(322, 458), (1545, 458), (1545, 600), (1360, 640), (1000, 625), (760, 612),
             (680, 590), (560, 590), (505, 540), (322, 500)],
            holes=[[(1290, 510), (1640, 510), (1640, 840), (1290, 840)]])
# Cloud is blue; anything warm (lanterns and their light) stays put, with a margin.
red, _, blue = art.split()
cool = ImageChops.subtract(blue, red).point(lambda v: 255 if v > 22 else 0).filter(ImageFilter.MinFilter(9))
ImageDraw.Draw(cool).rectangle((596, 570, 652, 645), fill=0)   # terrace lantern
mist = ImageChops.multiply(mist, cool)
mist = ImageChops.multiply(mist, gate(78, 122)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(5))

# Sky inside the window opening, stopping short of the roof beam and both rock walls.
sky = area([(300, 268), (1500, 92), (1528, 300), (1535, 440), (300, 440)])
sky = ImageChops.multiply(sky, gate(55, 90)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(5))

grass = area([(505, 568), (545, 558), (578, 578), (570, 600), (512, 602)],
             [(955, 620), (1018, 618), (1020, 634), (955, 636)]).filter(ImageFilter.GaussianBlur(4))
sway = grass

Image.merge('RGB', (mist, sky, sway)).resize((836, 471), Image.LANCZOS).save(DIR / 'motion-mask.png', optimize=True)
print('motion-mask.png written')

# The blossom branch is its own layer. build/blossom-clean.jpg is the same corner painted
# without the branch; where the two differ is the branch.
K = 3840 / 1672
BOX = (0, round(370 * K), round(420 * K), round(650 * K))   # source area 0,370 - 420,650
full = Image.open(DIR / 'brew-helper-desktop-4k.webp').convert('RGB').crop(BOX)
clean = Image.open(Path(__file__).with_name('blossom-clean.jpg')).convert('RGB').resize(full.size, Image.LANCZOS)
r, g, b = ImageChops.difference(full, clean).split()
diff = ImageChops.lighter(ImageChops.lighter(r, g), b).filter(ImageFilter.MedianFilter(3))
reach = Image.new('L', full.size, 0)
ImageDraw.Draw(reach).polygon([(x * K, (y - 370) * K) for x, y in
                               [(0, 386), (80, 392), (200, 410), (272, 396), (272, 436), (214, 470), (110, 520), (70, 590), (38, 622), (6, 622), (0, 590)]], fill=255)
matte = ImageChops.multiply(diff.point(lambda v: max(0, min(255, (v - 26) * 14))), reach)
matte = matte.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
under = matte.point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(3))
for name, rgb, alpha in (('blossom-branch.webp', full, matte), ('blossom-behind.webp', clean, under)):
    out = rgb.copy()
    out.putalpha(alpha)
    out.save(DIR / name, quality=93, method=6, exact=True)
print('blossom layers written')
