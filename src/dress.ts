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
const LOOSE = ['Tişört', 'Polo', 'Atlet'], TUCKED = ['Tişört', 'Polo', 'Atlet', 'Gömlek', 'Bluz', 'Body'], LONG = ['Palto', 'Kaban', 'Trençkot', 'Parka'], SHORT = ['Etek', 'Şort'];
/** From the collar to the waistband. */
const WAIST = 1.56;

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
  const box = (cloth: Cloth, scale: number, top: number, middle = 0): Box => ({ left: middle - cloth.axis * cloth.wide * scale, top: top - (cloth.hanger ?? 0) * cloth.tall * scale, wide: cloth.wide * scale, tall: cloth.tall * scale });
  const put = (entry: Worn, cloth: Cloth, place: Box, part = '', window?: Box) => {
    // Of a picture that still has its hanger, the hook at least stays out of sight.
    const hook = (cloth.hanger ?? 0) * place.tall * .62, shown = window ?? (hook ? { ...place, top: place.top + hook, tall: place.tall - hook } : undefined), edge = (cloth.edge ?? 0) * place.wide / cloth.wide;
    layers.push({ left: place.left - edge, top: place.top - edge, wide: place.wide + 2 * edge, tall: place.tall + 2 * edge, key: entry.item.id + part, item: entry.item, source: cloth.source, tint: entry.tint, window: shown });
    seen.push(shown ?? place); return place;
  };
  const spot = (entry: Worn, place: Box) => spots.push({ item: entry.item, left: place.left, top: place.top, wide: place.wide, tall: place.tall });

  // Of two tops the first is the outer one: a knit over a shirt, or an open shirt over a tee.
  const [over, under] = tops, openShirt = under && !!over.cloth.open && !under.cloth.collar ? over : undefined, top = openShirt ? under : over;
  const covered = !!outer?.cloth.back || !!openShirt, size = (entry: Worn) => LOOSE.includes(kind(entry)) ? covered ? .98 : 1.08 : 1;
  const jacketTop = -.03, coat = outer && LONG.includes(kind(outer)), jacketSize = coat ? 1.1 : 1.07;
  if (outer?.cloth.back) put(outer, outer.cloth.back, box(outer.cloth.back, jacketSize, jacketTop), '-back');
  // A closed jacket without an open front hangs behind the shoulder instead of hiding the top.
  const aside = outer && !outer.cloth.back ? outer : undefined;
  if (aside) spot(aside, put(aside, aside.cloth, box(aside.cloth, .98, .1, -.62)));

  let hem = 0;
  const wearLegs = () => {
    if (!legs) return;
    const short = SHORT.includes(kind(legs)), start = top || robe ? WAIST : 0, place = put(legs, legs.cloth, box(legs.cloth, short ? .94 : .93, start));
    hem = place.top + place.tall; spot(legs, { ...place, left: place.left - .1, wide: place.wide + .2 });
  };
  const wearTop = () => {
    if (!top) return;
    // The end of a tucked-in top is under the waistband, its sleeves are inside the jacket's.
    const place = box(top.cloth, size(top), neck(top) + (covered ? .05 : 0)), tucked = covered && !!legs && TUCKED.includes(kind(top));
    const collarOf = under && !openShirt ? under : undefined;
    if (collarOf && !collarOf.cloth.collar) put(collarOf, collarOf.cloth, box(collarOf.cloth, .92, place.top - .1), '-under', { left: -.45, top: place.top - .1, wide: .9, tall: .8 });
    const window = covered ? { left: -.56, top: place.top - .1, wide: 1.12, tall: tucked ? WAIST + .08 - place.top + .1 : place.tall + .2 } : undefined;
    put(top, top.cloth, place, '', window);
    if (collarOf?.cloth.collar) { const collar = collarOf.cloth.collar; put(collarOf, collar, box(collar, .98, place.top - .1), '-collar'); }
    spot(top, window ? { ...window, tall: Math.min(window.tall, WAIST) } : place);
    if (collarOf) spot(collarOf, { left: -.35, top: place.top - .12, wide: .7, tall: .42 });
    if (!legs) hem = Math.max(hem, place.top + place.tall);
    return tucked;
  };
  if (robe) { const place = put(robe, robe.cloth, box(robe.cloth, 1, 0)); spot(robe, place); hem = place.top + place.tall; }
  if (covered && top && TUCKED.includes(kind(top))) { wearTop(); wearLegs(); } else { wearLegs(); wearTop(); }
  if (openShirt) { const open = openShirt.cloth.open!, place = put(openShirt, open, box(open, 1.02, 0), '', outer?.cloth.back && { left: -.5, top: -.1, wide: 1, tall: open.tall * 1.02 + .1 }); spot(openShirt, { ...place, wide: place.wide / 2 - .3 }); spot(openShirt, { ...place, left: .3, wide: place.left + place.wide - .3 }); }
  if (outer?.cloth.back) {
    const place = put(outer, outer.cloth, box(outer.cloth, jacketSize, jacketTop)), edge = openShirt ? .5 : .28;
    spot(outer, { ...place, wide: -edge - place.left }); spot(outer, { ...place, left: edge, wide: place.left + place.wide - edge });
    hem = Math.max(hem, place.top + place.tall);
  }

  const right = () => Math.max(0, ...seen.map(place => place.left + place.wide)), bags = of('Çantalar'), small = of('Aksesuarlar'), bare = !!robe || !!legs && SHORT.includes(kind(legs));
  if (shoes) {
    const high = HIGH_SHOES.includes(kind(shoes)), scale = beside ? 1.36 : high ? 1.02 : 1.12, tall = shoes.cloth.tall * scale;
    const place = beside && layers.length ? box(shoes.cloth, scale, hem - tall + .03, .52 + scale / 2) : box(shoes.cloth, scale, hem + (!layers.length ? 0 : bare ? .1 : high ? -tall * .24 : -.07));
    const first = !layers.length;
    put(shoes, shoes.cloth, place);
    // The shaft of a boot goes up the trouser leg.
    if (high && !first && !beside && !bare) layers.unshift(layers.pop()!);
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
