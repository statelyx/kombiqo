import { expect, it, vi } from 'vitest';
// Pictures are named by their path here, as the app's own bundler does it with numbers.
await vi.hoisted(async () => { const { Module } = await import('node:module'); (Module as any)._extensions['.png'] = (module: any, file: string) => { module.exports = file; }; });
vi.mock('../src/worn-photo', () => ({ wornPhoto: async () => undefined }));
import { dress } from '../src/dress';
import { DEMO_ITEMS, Garment } from '../src/domain';
import { STARTERS } from '../src/starters';
import { prepareWorn, wornAs } from '../src/worn';
import { WORN } from '../src/worn-pictures';

const one = (category: Garment['category'], art: string, subtype: string) => ({ ...DEMO_ITEMS[0], id: `${category}-${art || subtype}`, name: subtype, category, art: art || undefined, subtype }) as Garment;
const jacket = one('Dış giyim', 'ceket-deri', 'Deri ceket'), tee = one('Üstler', 'tisort-beyaz', 'Tişört'), knit = one('Üstler', 'triko-ekru', 'Triko'), shirt = one('Üstler', 'gomlek-mavi', 'Gömlek'), jean = one('Altlar', 'jean-mavi', 'Jean'), sneaker = one('Ayakkabılar', 'sneaker-beyaz', 'Sneaker'), boot = one('Ayakkabılar', 'chelsea-siyah', 'Chelsea bot'), bag = one('Çantalar', '', 'El çantası');
const keys = (parts: Garment[], beside = false) => dress(parts.map(wornAs), beside).layers.map(layer => layer.key.replace(/^[^-]+-/, ''));

it('has a picture without a hanger for every sample piece', () => { for (const name of Object.keys(STARTERS)) expect(WORN[name], name).toBeDefined(); });
it('dresses in the order people do: lining, tucked tee, trousers, open jacket, shoes', () => {
  expect(keys([jacket, tee, jean, sneaker])).toEqual(['ceket-deri-back', 'tisort-beyaz', 'jean-mavi', 'ceket-deri', 'sneaker-beyaz']);
  expect(keys([knit, jean, sneaker])).toEqual(['jean-mavi', 'triko-ekru', 'sneaker-beyaz']);
  expect(keys([knit, jean, boot])).toEqual(['jean-mavi', 'triko-ekru', 'chelsea-siyah']);
  expect(keys([jacket, knit, jean])).toEqual(['ceket-deri-back', 'triko-ekru', 'jean-mavi', 'ceket-deri']);
});
it('lays a shirt collar over the knit and opens a shirt over a tee', () => {
  expect(keys([knit, shirt, jean])).toEqual(['jean-mavi', 'triko-ekru', 'gomlek-mavi-collar']);
  expect(dress([shirt, tee, jean].map(wornAs)).layers.at(-1)).toMatchObject({ key: shirt.id, source: WORN['gomlek-mavi'].open!.source });
});
it('shows the sleeves of a shirt under a vest and opens a shirt over a dress', () => {
  expect(keys([one('Üstler', 'yelek-orgu', 'Yelek'), shirt, jean])).toEqual(['gomlek-mavi-under', 'jean-mavi', 'yelek-orgu', 'gomlek-mavi-collar']);
  expect(dress([one('Elbiseler', 'elbise-beyaz', 'Elbise'), shirt].map(wornAs)).layers.at(-1)).toMatchObject({ key: shirt.id, source: WORN['gomlek-mavi'].open!.source });
});
it('keeps every piece in reach and inside the frame', () => {
  for (const beside of [false, true]) for (const parts of [[jacket, knit, shirt, jean, sneaker, bag], [one('Elbiseler', '', 'Elbise'), boot, bag], [sneaker], [bag], []]) {
    const { spots, bounds, layers } = dress(parts.map(wornAs), beside);
    for (const part of parts) expect(spots.some(spot => spot.item === part && spot.wide > 0 && spot.tall > 0)).toBe(true);
    for (const layer of layers) { const seen = layer.window ?? layer; expect(seen.top).toBeLessThan(bounds.top + bounds.tall); expect(seen.left).toBeLessThan(bounds.left + bounds.wide); }
    expect(Number.isFinite(bounds.wide) && bounds.wide > 0 && bounds.tall > 0).toBe(true);
  }
});
it('keeps the shoulders and sleeves of a top under every jacket', () => {
  const jackets = Object.entries(WORN).filter(([, cloth]) => cloth.back), tops = Object.entries(WORN).filter(([name]) => /^(tisort|triko|gomlek)/.test(name));
  expect(jackets.length).toBeGreaterThan(10);
  // The first cloth of a layer at `x`, from the neck, as its shoulder line tells.
  const start = (cloth: (typeof WORN)[string], layer: { top: number; tall: number; left: number }, x: number) => { const scale = layer.tall / (cloth.tall + 2 * cloth.edge!), at = Math.min(5, Math.max(0, (Math.abs(x) / scale - .2) / .05)), low = Math.min(4, Math.floor(at)), line = cloth.line!.slice(x < 0 ? 0 : 6); return layer.top + scale * (cloth.edge! + line[low] + (line[low + 1] - line[low]) * (at - low)); };
  for (const [outer, over] of jackets) for (const [name, cloth] of tops) {
    const { layers } = dress([one('Dış giyim', outer, 'Ceket'), one('Üstler', name, 'Triko'), jean].map((item, index) => ({ item, cloth: [over, cloth, WORN['jean-mavi']][index] }))), top = layers.find(layer => layer.key === `Üstler-${name}`)!, front = layers.at(-1)!;
    expect(top.window!.wide).toBeLessThanOrEqual(.9);
    for (const x of [-.45, -.35, -.25, .25, .35, .45]) expect(start(cloth, top, x), `${name} under ${outer} at ${x}`).toBeGreaterThan(start(over, front, x));
  }
});
it('never dresses a picture that could not be made ready: the drawing of its kind stands in', async () => {
  const own = { ...knit, art: undefined, image: 'data:image/png;base64,AA', studio: true, cutout: true } as Garment;
  expect(wornAs(own).rough).toBe(own.image);
  await prepareWorn(own);
  expect(wornAs(own)).toEqual({ item: own, cloth: WORN.triko, tint: own.color });
});
it('hides the sleeves of a dress under a jacket and leaves its skirt whole', () => {
  const boot = one('Ayakkabılar', 'chelsea-siyah', 'Chelsea bot'), parts = (dressed: string) => dress([one('Dış giyim', 'ceket-suet', 'Ceket'), one('Elbiseler', dressed, 'Elbise'), boot].map(wornAs)).layers.filter(layer => layer.item.category === 'Elbiseler');
  const [upper, middle, skirt] = parts('elbise-triko');
  for (const layer of [upper, middle]) expect(layer.window!.wide).toBeLessThan(1.25);
  expect(middle.window!.top + middle.window!.tall).toBeGreaterThan(upper.top + WORN['elbise-triko'].sleeves!);
  expect(skirt.window!.wide).toBeCloseTo(WORN['elbise-triko'].wide, 2);
  expect(parts('elbise-beyaz')).toHaveLength(2);
});
