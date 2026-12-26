import { expect, it, vi } from 'vitest';
// Pictures are named by their path here, as the app's own bundler does it with numbers.
await vi.hoisted(async () => { const { Module } = await import('node:module'); (Module as any)._extensions['.png'] = (module: any, file: string) => { module.exports = file; }; });
vi.mock('../src/worn-photo', () => ({ wornPhoto: async () => undefined }));
import { dress } from '../src/dress';
import { DEMO_ITEMS, Garment } from '../src/domain';
import { STARTERS } from '../src/starters';
import { wornAs } from '../src/worn';
import { WORN } from '../src/worn-pictures';

const one = (category: Garment['category'], art: string, subtype: string) => ({ ...DEMO_ITEMS[0], id: `${category}-${art || subtype}`, name: subtype, category, art: art || undefined, subtype }) as Garment;
const jacket = one('Dış giyim', 'ceket-deri', 'Deri ceket'), tee = one('Üstler', 'tisort-beyaz', 'Tişört'), knit = one('Üstler', 'triko-ekru', 'Triko'), shirt = one('Üstler', 'gomlek-mavi', 'Gömlek'), jean = one('Altlar', 'jean-mavi', 'Jean'), sneaker = one('Ayakkabılar', 'sneaker-beyaz', 'Sneaker'), boot = one('Ayakkabılar', 'chelsea-siyah', 'Chelsea bot'), bag = one('Çantalar', '', 'El çantası');
const keys = (parts: Garment[], beside = false) => dress(parts.map(wornAs), beside).layers.map(layer => layer.key.replace(/^[^-]+-/, ''));

it('has a picture without a hanger for every sample piece', () => { for (const name of Object.keys(STARTERS)) expect(WORN[name], name).toBeDefined(); });
it('dresses in the order people do: lining, tucked tee, trousers, open jacket, shoes', () => {
  expect(keys([jacket, tee, jean, sneaker])).toEqual(['ceket-deri-back', 'tisort-beyaz', 'jean-mavi', 'ceket-deri', 'sneaker-beyaz']);
  expect(keys([knit, jean, sneaker])).toEqual(['jean-mavi', 'triko-ekru', 'sneaker-beyaz']);
  expect(keys([knit, jean, boot])[0]).toBe('chelsea-siyah');
});
it('lays a shirt collar over the knit and opens a shirt over a tee', () => {
  expect(keys([knit, shirt, jean])).toEqual(['jean-mavi', 'triko-ekru', 'gomlek-mavi-collar']);
  expect(dress([shirt, tee, jean].map(wornAs)).layers.at(-1)).toMatchObject({ key: shirt.id, source: WORN['gomlek-mavi'].open!.source });
});
it('keeps every piece in reach and inside the frame', () => {
  for (const beside of [false, true]) for (const parts of [[jacket, knit, shirt, jean, sneaker, bag], [one('Elbiseler', '', 'Elbise'), boot, bag], [sneaker], [bag], []]) {
    const { spots, bounds, layers } = dress(parts.map(wornAs), beside);
    for (const part of parts) expect(spots.some(spot => spot.item === part && spot.wide > 0 && spot.tall > 0)).toBe(true);
    for (const layer of layers) { const seen = layer.window ?? layer; expect(seen.top).toBeLessThan(bounds.top + bounds.tall); expect(seen.left).toBeLessThan(bounds.left + bounds.wide); }
    expect(Number.isFinite(bounds.wide) && bounds.wide > 0 && bounds.tall > 0).toBe(true);
  }
});
it('hides the hook of a picture that still has its hanger', () => {
  const own = { ...knit, art: undefined, image: 'data:image/png;base64,AA', studio: true, cutout: true } as Garment, [layer] = dress([wornAs(own)]).layers;
  expect(layer.window!.top).toBeGreaterThan(layer.top); expect(layer.window!.top).toBeLessThan(0);
});
