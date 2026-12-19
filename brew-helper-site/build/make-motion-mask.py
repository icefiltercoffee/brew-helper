"""Writes assets/background/motion-mask.png: where the still is allowed to move.
R = sea of clouds, G = sky clouds.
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

Image.merge('RGB', (mist, sky, Image.new('L', SIZE, 0))).resize((836, 471), Image.LANCZOS).save(DIR / 'motion-mask.png', optimize=True)
print('motion-mask.png written')

# The blossom branch and the grass tufts are their own layer, so only the plants move and the
# rocks and door behind them hold still. Each build/*-clean.jpg is a patch painted without the
# plant; where it differs from the picture is the plant.
K = 3840 / 1672


def px(x, y):                      # source point -> pixel inside the layer
    return round(x * K), round(y * K) - round(370 * K)


size = px(1040, 660)
full = Image.open(DIR / 'brew-helper-desktop-4k.webp').convert('RGB').crop((0, round(370 * K), size[0], round(370 * K) + size[1]))
clean = full.copy()
matte = Image.new('L', size, 0)
PATCHES = [
    ('blossom-clean.jpg', (0, 370, 420, 650), False,
     [(0, 386), (80, 392), (200, 410), (272, 396), (272, 436), (214, 470), (110, 520), (70, 590), (38, 622), (6, 622), (0, 590)]),
    ('grass-a-clean.jpg', (480, 525, 630, 625), True,
     [(482, 560), (505, 538), (565, 528), (592, 548), (606, 575), (606, 612), (482, 612)]),
    ('grass-b-clean.jpg', (942, 597, 1032, 657), True,
     [(948, 608), (1028, 606), (1028, 642), (948, 642)]),
]
for name, (x0, y0, x1, y1), green_only, outline in PATCHES:
    at, end = px(x0, y0), px(x1, y1)
    patch = Image.open(Path(__file__).with_name(name)).convert('RGB').resize((end[0] - at[0], end[1] - at[1]), Image.LANCZOS)
    clean.paste(patch, at)
    was = full.crop((*at, *end))
    r, g, b = ImageChops.difference(was, patch).split()
    diff = ImageChops.lighter(ImageChops.lighter(r, g), b).filter(ImageFilter.MedianFilter(3))
    part = diff.point(lambda v: max(0, min(255, (v - (20 if green_only else 26)) * 14)))
    if green_only:                 # stone is blue-grey; leaves and seed heads are not
        r, g, b = was.split()
        leaf = ImageChops.subtract(ImageChops.lighter(r, g), b, 1, 128).point(lambda v: 255 if v > 121 else 0)
        part = ImageChops.multiply(part, leaf)
    reach = Image.new('L', was.size, 0)
    ImageDraw.Draw(reach).polygon([(px(x, y)[0] - at[0], px(x, y)[1] - at[1]) for x, y in outline], fill=255)
    matte.paste(ImageChops.multiply(part, reach), at)
matte = matte.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
under = matte.point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(3))
for name, rgb, alpha in (('blossom-branch.webp', full, matte), ('blossom-behind.webp', clean, under)):
    out = rgb.copy()
    out.putalpha(alpha)
    out.save(DIR / name, quality=93, method=6, exact=True)
print('plant layers written')
