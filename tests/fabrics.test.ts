import { expect, it } from 'vitest';
import { FABRICS, fabricIn, usualFabric, usualWeather } from '../src/fabrics';
import { SUBTYPES } from '../src/wardrobe-tools';

it('reads the fabric from the name or the composition', () => {
  expect(fabricIn('Regular fit tişört', 'DIŞ KISIM\n%60 pamuk, %40 polyester')).toBe('Pamuk');
  expect(fabricIn('Gömlek', '100% Linen')).toBe('Keten');
  expect(fabricIn('Palto', '', 'Kumaş: 55% yün 45% polyester')).toBe('Yün');
  expect(fabricIn('Slim fit jean', '%99 pamuk %1 elastan')).toBe('Denim');
  expect(fabricIn('Deri ceket', 'Dış: %100 poliüretan\nAstar: %100 polyester')).toBe('Suni deri');
  expect(fabricIn('Triko kazak', '%70 viskon %30 naylon')).toBe('Viskon');
});
it('stays silent when nothing says it', () => {
  expect(fabricIn('Regular fit tişört', 'Yüzde 100 memnuniyet. %50 indirim')).toBeUndefined();
  expect(usualFabric('Tişört')).toBeUndefined();
});
it('knows only kinds that exist', () => {
  const kinds = Object.values(SUBTYPES).flat();
  for (const kind of kinds) { const fabric = usualFabric(kind); if (fabric) expect(FABRICS).toContain(fabric); }
  expect(usualWeather('Palto')).toEqual({ warmth: 'Sıcak', seasons: ['Sonbahar', 'Kış'] });
  expect(usualWeather('Tişört')).toEqual({});
});
