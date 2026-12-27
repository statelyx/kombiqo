"""
Makes the pictures an outfit is dressed in: the product pictures without their hangers, and jackets with an open front.
Run after adding to src/starters.ts. A recoloured picture shares the outline of the one it was made from: add its name to
that family here. A new outline needs its own entry, all numbers in pixels of the product picture.
"""
import json
import re
from pathlib import Path
import cv2  # pip install opencv-python-headless pillow imagequant numpy
import imagequant
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
source, folder = root / 'assets/garments', root / 'assets/garments/worn'
LONGEST = 760
LINE = [side * at for side in (-1, 1) for at in (.2, .25, .3, .35, .4, .45)]

# names; `plain`: the one whose cloth looks least like wood; `rim`: the back of the collar, where the cloth ends behind the
# hanger; `axis`: middle of the body; `body`: width of the body without sleeves; `inner`: the inside of the neck, painted
# anew where a label or the bar cannot be filled from around it; `hem`: where the front ends and the inside of the back begins;
# `wood`: how strong and how light the hanger is, for cloth of a similar brown; `bare`: no sleeves, so the ends of the hanger stick out;
# `empty`: nothing is seen through the neck.
# `spots`: boxes with rests of the hook; `flared`: a skirt narrower at the waist than its clips are wide.
# `gaps`: boxes with rests of the dark ground between sleeve and body; `seams`: front edges of a jacket, left and right.
TOPS = [
    dict(names=['balikci-ekru', 'balikci-siyah', 'balikci-tutun'], plain='balikci-siyah', axis=479, body=500,
         rim=[(388, 121), (420, 116), (475, 113), (530, 116), (560, 121)], inner=[(404, 100), (556, 100), (558, 140), (540, 160), (500, 172), (470, 178), (430, 158), (404, 140)], depth=(.80, .42)),
    dict(names=['gomlek-beyaz', 'gomlek-cizgili', 'gomlek-mavi', 'gomlek-tereyagi'], plain='gomlek-mavi', axis=440, body=440,
         rim=[(355, 160), (395, 176), (440, 181), (485, 176), (527, 160)],
         collar=[(355, 150), (318, 203), (301, 340), (384, 303), (437, 364), (490, 300), (578, 340), (566, 213), (530, 150)],
         seams=([(353, 150), (360, 230), (398, 300), (432, 352), (432, 1230)], [(529, 150), (522, 230), (484, 300), (438, 352), (436, 1230)])),
    dict(names=['tisort-beyaz'], plain='tisort-beyaz', axis=462, body=570, rim=[(330, 235), (370, 250), (465, 265), (560, 250), (605, 235)], bar=(340, 366)),
    dict(names=['tisort-siyah'], plain='tisort-siyah', axis=487, body=575, rim=[(360, 205), (400, 222), (487, 236), (570, 222), (612, 205)], bar=(300, 336)),
    dict(names=['triko-bordo', 'triko-gri', 'triko-zeytin'], plain='triko-gri', axis=425, body=460,
         rim=[(303, 190), (345, 212), (425, 226), (505, 212), (548, 190)], inner=[(336, 252), (425, 262), (514, 252), (500, 281), (470, 304), (425, 319), (386, 309), (366, 298), (350, 281)], depth=(.86, .66),
         hem=[(195, 1182), (240, 1163), (285, 1149), (340, 1143), (425, 1142), (510, 1146), (535, 1146), (560, 1150), (600, 1160), (655, 1182)], gaps=[(162, 1020, 172, 1056), (674, 1014, 692, 1046)]),
    dict(names=['triko-cizgili', 'triko-ekru', 'triko-kiremit', 'triko-kobalt', 'triko-pudra', 'triko-tereyagi', 'triko-visne'], plain='triko-kobalt', axis=475, body=472,
         rim=[(355, 178), (400, 198), (480, 206), (555, 198), (600, 178)]),
    dict(names=['kapsonlu-gri'], plain='kapsonlu-gri', axis=329, body=384, rim=[(207, 112), (260, 108), (331, 106), (395, 108), (452, 112)]),
    dict(names=['yelek-orgu'], plain='yelek-orgu', axis=226, body=357, rim=[(125, 152), (165, 170), (227, 177), (288, 170), (328, 152)], bar=(243, 262), bare=True),
    dict(names=['kazak-orgu'], plain='kazak-orgu', axis=324, body=375, rim=[(242, 142), (275, 157), (325, 163), (375, 157), (407, 142)]),
    dict(names=['polo-ekru'], plain='polo-ekru', axis=307, body=369, rim=[(224, 137), (257, 155), (308, 162), (358, 155), (391, 137)]),
    dict(names=['elbise-triko'], plain='elbise-triko', axis=323, body=332, rim=[(243, 138), (280, 156), (325, 162), (368, 156), (404, 138)]),
    dict(names=['elbise-beyaz'], plain='elbise-beyaz', axis=224, body=300, rim=[(107, 138), (341, 138)], bare=True, empty=True),
]
JACKETS = [
    dict(names=['blazer-gri', 'blazer-kahve', 'blazer-lacivert'], plain='blazer-lacivert', axis=490, body=490, rim=[(405, 158), (440, 170), (490, 174), (540, 170), (578, 158)],
         seams=([(405, 150), (405, 215), (420, 330), (490, 690), (486, 760), (484, 1000), (440, 1209)], [(578, 150), (578, 215), (560, 330), (505, 650), (500, 760), (500, 1000), (560, 1209)])),
    dict(names=['palto-antrasit', 'palto-camel', 'palto-lacivert', 'palto-siyah'], plain='palto-lacivert', axis=418, body=456, rim=[(328, 136), (365, 150), (415, 155), (465, 150), (508, 136)],
         seams=([(330, 130), (335, 190), (420, 520), (424, 640), (424, 1230)], [(508, 130), (500, 190), (430, 500), (426, 640), (428, 1230)])),
    dict(names=['ceket-deri', 'deri-kahve'], plain='ceket-deri', axis=487, body=500, rim=[(400, 125), (440, 142), (487, 146), (530, 142), (570, 125)],
         seams=([(400, 120), (402, 200), (420, 290), (480, 440), (420, 600), (390, 800), (385, 1161)], [(572, 120), (570, 200), (560, 300), (495, 420), (430, 600), (400, 800), (395, 1161)])),
    dict(names=['ceket-denim'], plain='ceket-denim', axis=480, body=490, rim=[(388, 138), (430, 150), (480, 154), (530, 150), (575, 138)], inner=[(405, 205), (440, 168), (525, 168), (562, 205), (528, 300), (516, 320), (450, 320), (438, 300)], depth=(1.0, .86),
         seams=([(388, 130), (400, 220), (440, 310), (455, 330), (455, 1174)], [(575, 130), (565, 220), (525, 310), (470, 330), (458, 1174)])),
    dict(names=['ceket-suet'], plain='ceket-suet', axis=321, body=368, rim=[(243, 125), (275, 141), (322, 152), (370, 141), (400, 125)], wood=(45, 185),
         seams=([(243, 125), (262, 170), (312, 215), (318, 240), (318, 734)], [(400, 125), (385, 170), (332, 215), (320, 240), (320, 734)])),
    dict(names=['trenckot-bej'], plain='trenckot-bej', axis=323, body=385, rim=[(262, 119), (295, 133), (335, 139), (375, 133), (397, 119)], bar=(228, 250), wood=(80, 205),
         seams=([(262, 119), (290, 235), (322, 370), (358, 480), (358, 983)], [(397, 119), (378, 235), (342, 370), (360, 480), (360, 983)])),
    dict(names=['mont-siyah'], plain='mont-siyah', axis=334, body=410, rim=[(266, 84), (300, 88), (338, 90), (376, 88), (412, 84)], spots=[(300, 80, 376, 112)],
         seams=([(266, 84), (300, 130), (332, 160), (336, 180), (336, 764)], [(412, 84), (376, 130), (342, 160), (338, 180), (338, 764)])),
]
# A shirt also comes with an open front, to wear over a tee, and as its collar alone, to lie over a crew neck.
# `top`: where the waistband begins; `clips`: the columns the clips cover.
BOTTOMS = [
    dict(names=['jean-acik', 'jean-ekru', 'jean-gri', 'jean-indigo', 'jean-mavi'], axis=239, body=349, top=198, clips=[(74, 116), (358, 410)]),
    dict(names=['chino-bej', 'pantolon-ekru', 'pantolon-gri', 'pantolon-kahve', 'pantolon-siyah'], axis=230, body=373, top=197, clips=[(74, 112), (358, 402)]),
    dict(names=['etek-saten'], axis=235, body=373, top=149, clips=[(64, 116), (348, 394)], flared=True),
]
# Our own drawings never had a hanger. They are grey and take the colour of the piece.
DRAWN = dict(tisort=226, gomlek=226, cizgili=226, triko=226, elbise=184, etek=208, jean=222, pantolon=232, sort=238, bot=374, loafer=383, sneaker=407, canta=370, sal=208)
DRAWN_COLLAR = [(196, 40), (170, 66), (186, 118), (222, 92), (256, 122), (290, 92), (326, 118), (342, 66), (316, 40)]
DRAWN_SHIRT = ([(200, 40), (212, 80), (254, 114), (254, 580)], [(312, 40), (300, 80), (258, 114), (258, 580)])
DRAWN_JACKETS = dict(blazer=([(222, 40), (226, 90), (253, 262), (253, 580)], [(290, 40), (286, 90), (259, 262), (259, 580)]), mont=([(255, 0), (255, 580)], [(257, 0), (257, 580)]))
FALL = 4.4  # degrees each front falls away from the middle

read = lambda name: np.array(Image.open(source / f'{name}.png').convert('RGBA'))
smooth = lambda points, xs: np.interp(xs, *zip(*points)) if len(points) < 3 else np.polyval(np.polyfit(*zip(*points), min(4, len(points) - 1)), xs)

def region(points, shape, soft=0):
    mask = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.array(points, np.int32) * 16], 255, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(mask, (0, 0), soft) if soft else mask

def fill(picture, mask, wrong):
    """Continues the cloth over `mask`. Neither see-through pixels nor `wrong` ones bleed into it."""
    ys, xs = np.where(mask)
    if not len(ys): return
    box = np.s_[max(ys.min() - 60, 0):ys.max() + 60, max(xs.min() - 60, 0):xs.max() + 60]
    unknown = (mask | wrong | (picture[..., 3] < 220))[box]
    cloth = cv2.inpaint(picture[..., :3][box].copy(), unknown.astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
    where = mask[box]
    picture[box][..., :3][where] = cloth[where]
    picture[..., 3][mask] = 255

def without_hanger(name, family):
    plain = read(family['plain'])
    height, width = plain.shape[:2]
    y, x = np.mgrid[:height, :width]
    rim, (left, right) = family['rim'], (family['rim'][0][0], family['rim'][-1][0])
    vivid, pale = family.get('wood', (60 if family['plain'] == 'tisort-beyaz' else 45, 95))
    hue, strength, light = np.moveaxis(cv2.cvtColor(plain[..., :3], cv2.COLOR_RGB2HSV), -1, 0)
    wood = (hue >= 4) & (hue <= 22) & (strength > vivid) & (light > pale) & (plain[..., 3] > 40) & (y < 370) & (family.get('bare', False) | (x > left - 25) & (x < right + 25))
    thin = cv2.dilate(wood.astype(np.uint8), np.ones((3, 3))) > 0
    wood = cv2.dilate(cv2.morphologyEx(wood.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7))), np.ones((9, 9))) > 0
    if 'bar' in family: wood |= (y > family['bar'][0]) & (y < family['bar'][1]) & (hue >= 4) & (hue <= 24) & (strength > 14) & (light > 60) & (x > left + 20) & (x < right - 20)
    if family.get('bare'):
        # The ends beside the armholes, and with an empty neck all of it, are taken away instead of filled.
        ends = thin & ((x < left - 12) | (x > right + 12) | family.get('empty', False))
        wood = wood & (x >= left - 12) & (x <= right + 12)
    curve, inside = smooth(rim, np.arange(width))[None], ((x >= left) & (x <= right))
    picture, highest = read(name), min(point[1] for point in rim)
    if family.get('bare'):
        picture[..., 3][ends] = 0
        # Crumbs of the hanger that are left beside the cloth.
        count, parts, sizes, _ = cv2.connectedComponentsWithStats((picture[..., 3] > 60).astype(np.uint8))
        cloth = cv2.dilate((parts == 1 + np.argmax(sizes[1:, 4])).astype(np.uint8), np.ones((3, 3))) > 0
        picture[~cloth] = 0
    if family.get('empty'):
        picture[y < highest] = 0
        return picture
    above = inside & (y < curve)
    see_through = inside & ~above & (picture[..., 3] < 250) & (y < curve.max() + 45)
    alpha = picture[..., 3].copy()
    mask = ((wood | see_through) & inside & ~above) | (wood & ~inside & (alpha > 0) & (y > highest))
    for x0, y0, x1, y1 in family.get('spots', []): mask |= (x >= x0) & (x < x1) & (y >= y0) & (y < y1) & ~above
    fill(picture, mask, wood | (above & ('spots' in family)))
    if 'inner' in family:
        # The far inside of the neck lies in the shade of the collar.
        neck, (bright, dark) = region(family['inner'], picture.shape, 1.2) / 255 * inside * ~above, family['depth']
        ring = (cv2.dilate((neck > .5).astype(np.uint8), np.ones((41, 41))) > 0) & (neck < .02) & (alpha > 250) & ~wood & (y > highest + 40)
        cloth = np.median(picture[..., :3][ring], axis=0) if name != 'ceket-denim' else np.array([112, 122, 138])
        ys = [point[1] for point in family['inner']]
        shade = np.clip((y - min(ys)) / (max(ys) - min(ys)), 0, 1)
        grain = np.random.default_rng(1).normal(0, 1, (height, width))
        painted = np.clip(cloth * (bright + (dark - bright) * (1 - shade if name.startswith('triko') else shade))[..., None] + cv2.GaussianBlur(grain, (0, 0), .8)[..., None] * 5, 0, 255)
        picture[..., :3] = picture[..., :3] * (1 - neck[..., None]) + painted * neck[..., None]
        picture[..., 3] = np.maximum(picture[..., 3], (neck * 255).astype(np.uint8))
    picture[(y < highest - 2) | above] = 0
    edge = inside & ~above & (y - curve < 1.5)
    picture[..., 3][edge] = (picture[..., 3] * np.clip((y - curve) / 1.5, 0, 1))[edge].astype(np.uint8)
    if 'hem' in family:
        ends, below = family['hem'], np.interp(np.arange(width), *zip(*family['hem']))[None]
        across = (x >= ends[0][0]) & (x <= ends[-1][0])
        picture[..., 3] = np.where(across, picture[..., 3] * np.clip(below - y, 0, 1), picture[..., 3]).astype(np.uint8)
    for x0, y0, x1, y1 in family.get('gaps', []):
        ground = (plain[..., :3].max(-1) < 105) & (x > x0) & (x < x1) & (y > y0) & (y < y1)
        picture[..., 3][cv2.dilate(ground.astype(np.uint8), np.ones((3, 3))) > 0] = 0
    return picture

def without_clips(name, family):
    picture = read(name)
    y, x = np.mgrid[:picture.shape[0], :picture.shape[1]]
    clips = np.zeros(picture.shape[:2], bool)
    for start, end in family['clips']: clips |= (x > start) & (x < end) & (y < family['top'] + 32) & (y >= family['top'])
    fill(picture, clips, y < family['top'])
    picture[y < family['top']] = 0
    if family.get('flared'):
        # Clips wider than the cloth: its sides are drawn on upwards.
        rows = np.arange(family['top'] + 40, family['top'] + 140)
        for side in (0, -1):
            edge = np.polyval(np.polyfit(rows, [np.where(picture[row, :, 3] > 128)[0][side] for row in rows], 1), y)
            outside = (x < edge) if side == 0 else (x > edge)
            picture[..., 3][outside & (y < family['top'] + 40)] = 0
    return picture

scaled = lambda picture, size: np.array(Image.fromarray(picture).convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA'))

def opened(picture, seams, axis, neck):
    """Both fronts of a jacket fall away from the neck, as when it is worn open."""
    height, width = picture.shape[:2]
    room = int(height * np.tan(np.radians(FALL))) + 20
    sheet = np.zeros((height + 40, width + 2 * room, 4), np.float32)
    for side, seam in enumerate(seams):
        edge = [(0, 0), *seam, (0, height)] if side == 0 else [(width, 0), *seam, (width, height)]
        half = picture.astype(np.float32)
        alpha = half[..., 3] / 255 * (region(edge, picture.shape, .7) / 255)
        half = np.dstack([half[..., :3] * alpha[..., None], alpha * 255])
        turn = cv2.getRotationMatrix2D((axis, neck), -FALL if side == 0 else FALL, 1)
        turn[:, 2] += (room + (-9 if side == 0 else 9), 0)
        half = cv2.warpAffine(half, turn, (sheet.shape[1], sheet.shape[0]), flags=cv2.INTER_CUBIC)
        sheet = half + sheet * (1 - np.clip(half[..., 3:], 0, 255) / 255)
    alpha = np.clip(sheet[..., 3:], 0, 255)
    colour = np.where(alpha > 0, sheet[..., :3] * 255 / np.maximum(alpha, 1), 0)
    return np.dstack([np.clip(colour, 0, 255), alpha]).astype(np.uint8), axis + room

written = {}
FILES = {'': '', 'back': '-ic', 'collar': '-yaka', 'open': '-acik'}
def save(name, picture, axis, body, part='', longest=LONGEST):
    ys, xs = np.where(picture[..., 3] > 24)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cut = picture[y0:y1, x0:x1]
    height, width = cut.shape[:2]
    scale = min(1, longest / max(height, width))
    small = Image.fromarray(scaled(cut, (round(width * scale), round(height * scale))))
    # Room for the shadow, which is a blurred copy and would end at the edge of the picture.
    room = round(max(small.size) * .06)
    sheet = Image.new('RGBA', (small.width + 2 * room, small.height + 2 * room))
    sheet.paste(small, (room, room))
    around = room / max(small.size) * max(width, height)
    imagequant.quantize_pil_image(sheet, dithering_level=.8, max_colors=256).save(folder / f'{name}{FILES[part]}.png', optimize=True)
    # Sizes are told in widths of the body, so that every garment fits every other one.
    # The shoulder line: how far below the top of the picture the cloth begins, at LINE to the left and right of the middle.
    middle = axis - x0
    line = [int(np.argmax(cut[:, column, 3] > 128)) if 0 <= column < width and (cut[:, column, 3] > 128).any() else height for column in (round(middle + at * body) for at in LINE)]
    centre = np.where(cut[:, min(width - 1, max(0, round(middle - body * .12))), 3] > 128)[0]
    # Rows in which something hangs beside the body with a gap in between. A curved hem parts too, so not near the end.
    solid = (cut[:height * 3 // 4, :, 3] > 128).astype(np.int8)
    beside = np.where((np.diff(solid, axis=1, prepend=0) == 1).sum(1) > 1)[0]
    entry = dict(wide=round(width / body, 3), tall=round(height / body, 3), axis=round((axis - x0) / width, 3), edge=round(around / body, 3), line=[round(value / body, 2) for value in line], hem=round(int(centre.max()) / body, 2) if len(centre) else round(height / body, 2), sleeves=round(int(beside.max()) / body, 2) if len(beside) else 0)
    if not part: written[name] = entry
    else: written[name][part] = entry

def jacket(name, picture, axis, body, seams, neck, collar=None):
    front, middle = opened(picture, seams, axis, neck)
    save(name, front, middle, body)
    # Behind the person the lining shows: the same jacket, closed and in the shade.
    # Only the part between the ends of the collar: its shoulders and cuffs would show beside the fronts that fell away.
    lining = picture.copy()
    left, right = collar or (axis - body * .24, axis + body * .24)
    lining[:, :int(left)] = lining[:, int(right):] = lining[int(picture.shape[0] * .75):] = 0
    lining[..., :3] = lining[..., :3] * .72
    save(name, lining, axis, body, 'back', 420)

def shirt(name, picture, axis, body, collar, seams, neck):
    save(name, picture, axis, body)
    alone = picture.copy()
    alone[..., 3] = (alone[..., 3] / 255 * region(collar, picture.shape, .6)).astype(np.uint8)
    save(name, alone, axis, body, 'collar', 420)
    front, middle = opened(picture, seams, axis, neck)
    save(name, front, middle, body, 'open')

folder.mkdir(exist_ok=True)
for family in TOPS:
    for name in family['names']:
        picture = without_hanger(name, family)
        if 'collar' in family: shirt(name, picture, family['axis'], family['body'], family['collar'], family['seams'], family['rim'][0][1])
        else: save(name, picture, family['axis'], family['body'])
for family in JACKETS:
    for name in family['names']: jacket(name, without_hanger(name, family), family['axis'], family['body'], family['seams'], family['rim'][0][1], (family['rim'][0][0] - 8, family['rim'][-1][0] + 8))
for family in BOTTOMS:
    for name in family['names']: save(name, without_clips(name, family), family['axis'], family['body'])
for name, body in DRAWN.items():
    if name in ('gomlek', 'cizgili'): shirt(name, read(name), 256, body, DRAWN_COLLAR, DRAWN_SHIRT, 60)
    else: save(name, read(name), 256, body)
for name, body in dict([('canta-suet', 563)]).items(): save(name, read(name), 281, body)
for name, seams in DRAWN_JACKETS.items(): jacket(name, read(name), 256, 226, seams, 60)

known = re.findall(r"^  '?([\w-]+)'?: require", (root / 'src/starters.ts').read_text(), re.M)
shoes = re.compile('bot|cizme|sandalet|kosu|sneaker|loafer|klasik|bez|retro|postal|chelsea')
missing = [name for name in known if name not in written and not shoes.match(name)]
if missing: raise SystemExit(f'No outline for: {", ".join(missing)}')
# Shoes are worn as they are; their width counts as one.
for name in known:
    if name not in written: picture = read(name); save(name, picture, picture.shape[1] / 2, picture.shape[1], longest=560)

worn_below = [name for family in BOTTOMS for name in family['names']] + ['canta-suet', 'etek', 'jean', 'pantolon', 'sort', 'canta', 'sal']
def line(name, entry, part=''):
    numbers = ', '.join(f'{key}: {value}' for key, value in entry.items() if key in ('wide', 'tall', 'axis', 'edge'))
    if not shoes.match(name) and part not in ('back', 'collar') and not name in worn_below: numbers += f", line: {entry['line']}, hem: {entry['hem']}"
    if name.startswith('elbise'): numbers += f", sleeves: {entry['sleeves']}"
    parts = ''.join(f', {key}: {line(name, entry[key], key)}' for key in ('back', 'collar', 'open') if key in entry)
    return f"{{ source: require('../assets/garments/worn/{name}{FILES[part]}.png'), {numbers}{parts} }}"

lines = ''.join(f"  '{name}': {line(name, entry)},\n" for name, entry in written.items())
(root / 'src/worn-pictures.ts').write_text(f'''/** A garment without its hanger, as it is worn. `wide` and `tall`: its size in widths of the body; `axis`: the middle of the body, as a share of its width; `edge`: the empty border around it, room for its shadow; `line`: its shoulder line, see LINE in dress.ts; `hem`: how far down the body of a top reaches, its sleeves may be longer; `sleeves`: how far down the sleeves of a dress hang beside it. */
export type Cloth = {{ source: number | {{ uri: string }}; wide: number; tall: number; axis: number; edge?: number; line?: number[]; hem?: number; sleeves?: number; /** The lining behind the person, for a jacket worn open. */ back?: Cloth; /** The collar alone, to lie over a crew neck. */ collar?: Cloth; /** With an open front, over another top. */ open?: Cloth }};
/** Written by scripts/worn-pictures.py from the pictures in starters.ts. */
export const WORN: Record<string, Cloth> = {{
{lines}}};
''')
print(len(written), 'pictures,', sum(file.stat().st_size for file in folder.glob('*.png')) // 1024, 'KB')
