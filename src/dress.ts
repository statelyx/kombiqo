import type { Garment } from './domain';
import type { Cloth } from './worn-pictures';
import { typeOf } from './wardrobe-tools';

/** A piece and the picture it is worn in. `tint`: a grey drawing that takes the colour of the piece. */
export type Worn = { item: Garment; cloth: Cloth; tint?: string };
type Box = { left: number; top: number; wide: number; tall: number };
/** One picture of the dressed figure, back to front. All sizes in widths of the body, from the middle of the neck. */
export type Layer = Box & { key: string; item: Garment; source: Cloth['source']; tint?: string; /** Only this part of it shows. */ window?: Box };
export type Figure = { layers: Layer[]; /** Where a tap finds each piece, topmost last. */ spots: (Box & { item: Garment })[]; bounds: Box };

const HIGH_SHOES = ['Bot', 'Chelsea bot', 'Postal', 'Trekking botu', 'Çizme'];
const LOOSE = ['Tişört', 'Polo', 'Atlet'], LONG = ['Palto', 'Kaban', 'Trençkot', 'Parka'], SHORT = ['Etek', 'Şort'];
/** From the collar to the waistband. */
const WAIST = 1.56;
/** Where a shoulder line is measured, to the left and right of the neck. */
const LINE = [.2, .25, .3, .35, .4, .45];
/** What lies under something else shows only this far from the middle: its sleeves are inside the other's. */
const INSIDE = .45;
const low = (cloth: Cloth) => cloth.hem ?? cloth.tall;
/** How far below its top the cloth begins at `x`. */
function shoulder(cloth: Cloth, scale: number, x: number): number {
  const line = cloth.line, at = Math.min(LINE.length - 1, Math.max(0, (Math.abs(x) / scale - LINE[0]) / .05)), from = x < 0 ? 0 : LINE.length, step = Math.min(LINE.length - 2, Math.floor(at));
  return line ? scale * (line[from + step] + (line[from + step + 1] - line[from + step]) * (at - step)) : 0;
}
/** How far down `inner` has to go for its shoulders to stay under those of `outer`. Both start at the given height. */
function under(inner: Cloth, scale: number, top: number, outer: Cloth, outerScale: number, outerTop: number): number {
  if (!inner.line || !outer.line) return top;
  return Math.max(top, ...LINE.flatMap(at => [-at, at]).map(x => outerTop + shoulder(outer, outerScale, x) - shoulder(inner, scale, x) + .025));
}

/**
 * Dresses an outfit the way it is worn, without a body: the top over the waistband, the shoes at the hem, a jacket open
 * over both, a shirt's collar over the knit. `beside`: there is more room to the sides than below, so the shoes stand next
 * to the legs and everything can be larger.
 */
export function dress(worn: Worn[], beside = false): Figure {
  const of = (category: Garment['category']) => worn.filter(entry => entry.item.category === category);
  const [outer] = of('Dış giyim'), [robe] = of('Elbiseler'), [legs] = of('Altlar'), [shoes, ...moreShoes] = of('Ayakkabılar'), tops = of('Üstler');
  const kind = (entry: Worn) => typeOf(entry.item) ?? '';
  const neck = (entry: Worn) => kind(entry) === 'Balıkçı yaka' ? -.13 : 0;
  const layers: Layer[] = [], seen: Box[] = [], spots: Figure['spots'] = [];
  const box = (cloth: Cloth, scale: number, top: number, middle = 0): Box => ({ left: middle - cloth.axis * cloth.wide * scale, top, wide: cloth.wide * scale, tall: cloth.tall * scale });
  const put = (entry: Worn, cloth: Cloth, place: Box, part = '', window?: Box) => {
    const edge = (cloth.edge ?? 0) * place.wide / cloth.wide;
    layers.push({ left: place.left - edge, top: place.top - edge, wide: place.wide + 2 * edge, tall: place.tall + 2 * edge, key: entry.item.id + part, item: entry.item, source: cloth.source, tint: entry.tint, window });
    seen.push(window ?? place); return place;
  };
  const spot = (entry: Worn, place: Box) => spots.push({ item: entry.item, left: place.left, top: place.top, wide: place.wide, tall: place.tall });

  // Of two tops the first is the outer one: a knit over a shirt, or an open shirt over a tee.
  // Over a dress a shirt is worn open as well, or it would hide the dress.
  const [over, second] = tops, openShirt = over?.cloth.open && (second ? !second.cloth.collar : robe && !outer) ? over : undefined, top = openShirt ? second : over;
  const covered = !!outer?.cloth.back || !!openShirt, size = (entry: Worn) => LOOSE.includes(kind(entry)) ? covered ? .98 : 1.08 : 1;
  const jacketTop = -.03, coat = outer && LONG.includes(kind(outer)), jacketSize = coat ? 1.1 : 1.07;
  if (outer?.cloth.back) put(outer, outer.cloth.back, box(outer.cloth.back, jacketSize, jacketTop), '-back');
  const hemOfJacket = outer ? jacketTop + outer.cloth.tall * jacketSize : 0, shirtTop = openShirt && outer?.cloth.back ? under(openShirt.cloth.open!, 1.02, 0, outer.cloth, jacketSize, jacketTop) : 0;
  /** The place of something worn under the jacket or the open shirt. */
  const below = (cloth: Cloth, scale: number, top: number) => {
    const start = openShirt ? under(cloth, scale, top, openShirt.cloth.open!, 1.02, shirtTop) : top;
    return outer?.cloth.back ? under(cloth, scale, start, outer.cloth, jacketSize, jacketTop) : start;
  };

  // The waistband lies higher when the top is too short to reach under it.
  let hem = 0, waist = WAIST;
  // A vest has no sleeves, so those of the shirt under it show. The trousers go over the shirt's hem.
  const sleeves = top && second && !openShirt && !covered && kind(top) === 'Yelek' && second.cloth.collar ? second : undefined;
  if (sleeves) put(sleeves, sleeves.cloth, box(sleeves.cloth, .98, neck(top) - .1), '-under');
  const wearLegs = () => {
    if (!legs) return;
    const short = SHORT.includes(kind(legs)), start = top || robe ? waist : 0, place = put(legs, legs.cloth, box(legs.cloth, short ? .94 : .93, start));
    hem = place.top + place.tall; spot(legs, { ...place, left: place.left - .1, wide: place.wide + .2 });
  };
  const wearTop = () => {
    if (!top) return;
    // Under a jacket every top is tucked in: a hem and sleeves of its own would show beside the jacket's.
    const start = neck(top) + (covered ? .05 : 0), place = box(top.cloth, size(top), covered ? below(top.cloth, size(top), start) : start), collarOf = second && !openShirt ? second : undefined;
    if (collarOf && !collarOf.cloth.collar) { const high = under(collarOf.cloth, .92, place.top - .1, top.cloth, size(top), place.top); put(collarOf, collarOf.cloth, box(collarOf.cloth, .92, high), '-under', { left: -INSIDE, top: high, wide: 2 * INSIDE, tall: .8 }); }
    if (covered) waist = Math.min(WAIST, place.top + low(top.cloth) * size(top) - .1);
    const end = legs ? waist + .08 : Math.min(place.top + place.tall, outer ? hemOfJacket - .2 : Infinity), window = covered ? { left: -INSIDE, top: place.top, wide: 2 * INSIDE, tall: end - place.top } : undefined;
    put(top, top.cloth, place, '', window);
    if (collarOf?.cloth.collar) { const collar = collarOf.cloth.collar; put(collarOf, collar, box(collar, .98, place.top - .1), '-collar'); }
    spot(top, window ? { ...window, tall: waist - window.top } : place);
    if (collarOf) spot(collarOf, { left: -.35, top: place.top - .12, wide: .7, tall: .42 });
    if (!legs) hem = Math.max(hem, window ? window.top + window.tall : place.top + place.tall);
  };
  if (robe) {
    const place = box(robe.cloth, 1, covered ? below(robe.cloth, 1, .05) : 0), half = Math.min(Math.max(1.3, openShirt ? 0 : hemOfJacket - .35 - place.top), place.tall * .85);
    // Its skirt is free, its sleeves are inside the jacket's as far down as they reach.
    if (covered) {
      const free = Math.max(half, Math.min(place.tall, robe.cloth.sleeves ?? 0) + .02);
      put(robe, robe.cloth, place, '-upper', { left: -INSIDE, top: place.top, wide: 2 * INSIDE, tall: half });
      if (free > half) put(robe, robe.cloth, place, '-middle', { left: -INSIDE - .15, top: place.top + half - .01, wide: 2 * INSIDE + .3, tall: free - half + .01 });
      if (free < place.tall) put(robe, robe.cloth, place, '', { ...place, top: place.top + free - .01, tall: place.tall - free + .01 });
    } else put(robe, robe.cloth, place);
    spot(robe, place); hem = place.top + place.tall;
  }
  const wearOpenShirt = () => {
    if (!openShirt) return;
    const open = openShirt.cloth.open!, place = box(open, 1.02, shirtTop);
    if (outer?.cloth.back) {
      // Under a jacket its two edges stand closer together, or only one of them would show beside the lapels. Their ends go into the trousers.
      const tall = Math.min(place.tall, (legs ? waist + .08 : hemOfJacket - .2) - place.top);
      for (const side of [-1, 1]) put(openShirt, open, { ...place, left: place.left - side * .05 }, side < 0 ? '-left' : '', { left: side < 0 ? -INSIDE : 0, top: place.top, wide: INSIDE, tall });
      for (const left of [-INSIDE, .1]) spot(openShirt, { left, top: place.top, wide: INSIDE - .1, tall });
    } else {
      put(openShirt, open, place);
      spot(openShirt, { ...place, wide: -.3 - place.left }); spot(openShirt, { ...place, left: .3, wide: place.left + place.wide - .3 });
    }
  };
  if (covered && top) { wearTop(); if (outer?.cloth.back) wearOpenShirt(); wearLegs(); if (!outer?.cloth.back) wearOpenShirt(); } else { if (top) waist = Math.min(WAIST, neck(top) + low(top.cloth) * size(top) - .1); wearLegs(); wearTop(); wearOpenShirt(); }
  if (outer?.cloth.back) {
    const place = put(outer, outer.cloth, box(outer.cloth, jacketSize, jacketTop)), edge = openShirt ? INSIDE : .28;
    spot(outer, { ...place, wide: -edge - place.left }); spot(outer, { ...place, left: edge, wide: place.left + place.wide - edge });
    hem = Math.max(hem, place.top + place.tall);
  }

  const right = () => Math.max(0, ...seen.map(place => place.left + place.wide)), bags = of('Çantalar'), small = of('Aksesuarlar'), bare = !!robe || !!legs && SHORT.includes(kind(legs));
  if (shoes) {
    const high = HIGH_SHOES.includes(kind(shoes)), scale = beside ? 1.36 : high ? 1.02 : 1.12, tall = shoes.cloth.tall * scale;
    const place = beside && layers.length ? box(shoes.cloth, scale, hem - tall + .03, .52 + scale / 2) : box(shoes.cloth, scale, hem + (!layers.length ? 0 : bare ? .1 : -.07));
    put(shoes, shoes.cloth, place);
    spot(shoes, place);
    if (!beside) hem = place.top + place.tall;
  }
  // What is carried fills the free side: at the hand, or above the shoes when they stand there.
  const start = beside && shoes ? hem - shoes.cloth.tall * 1.36 - .14 : hem - (shoes && !beside ? 0 : .1);
  let x = beside && shoes ? .66 : right() + .04 - (robe || !shoes ? 0 : .5), y = start;
  for (const entry of [...bags, ...small, ...moreShoes]) {
    const scale = (entry.item.category === 'Çantalar' ? .9 : entry.item.category === 'Ayakkabılar' ? .9 : .62) / entry.cloth.wide, tall = entry.cloth.tall * scale;
    if (!layers.length) y = tall;
    if (y - tall < .7 && y !== start) { y = start; x += 1; }
    const place = put(entry, entry.cloth, { left: x, top: y - tall, wide: entry.cloth.wide * scale, tall });
    spot(entry, place); y = place.top - .12;
  }
  const left = Math.min(...seen.map(place => place.left)), highest = Math.min(...seen.map(place => place.top));
  return { layers, spots, bounds: seen.length ? { left, top: highest, wide: right() - left, tall: Math.max(...seen.map(place => place.top + place.tall)) - highest } : { left: 0, top: 0, wide: 1, tall: 1 } };
}
