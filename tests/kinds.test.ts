import { expect, test } from 'vitest';
import type { Garment } from '../src/domain';
import { byKind, kindOf, kindsIn } from '../src/kinds';
import { ACROSS, DOWN, reliefFrom, reliefMesh } from '../src/relief';

const coat = (name: string, subtype?: string, category = 'Dış giyim') => ({ id: name, name, subtype, category, color: '#222222', colorName: 'Siyah', fit: 'Düz', styles: [], occasions: [] }) as unknown as Garment;
test('sorts outerwear into the kinds a shop uses', () => {
  expect([coat('Camel yün palto', 'Kaban'), coat('Lacivert kaban', 'Kaban'), coat('Mavi denim ceket', 'Ceket'), coat('Siyah deri ceket'), coat('Siyah mont', 'Mont'), coat('Kırmızı şişme mont'), coat('Ceket')].map(kindOf))
    .toEqual(['Palto', 'Kaban', 'Denim ceket', 'Deri ceket', 'Mont', 'Şişme mont', 'Ceket']);
});
test('keeps kinds together and leaves nothing out', () => {
  const items = [coat('Deri ceket'), coat('Palto A'), coat('Siyah deri ceket'), coat('Palto B')];
  expect(kindsIn(items)).toEqual(['Palto', 'Deri ceket']);
  expect(byKind(items).map(item => item.name)).toEqual(['Palto A', 'Palto B', 'Deri ceket', 'Siyah deri ceket']);
});
test('gives a shoe depth without moving its picture', () => {
  const width = 96, height = 60, alpha = Uint8Array.from({ length: width * height }, (_, i) => { const x = i % width, y = Math.floor(i / width); return x > 8 && x < 88 && y > 20 ? 255 : 0; });
  const depth = reliefFrom(alpha, width, height, width / height), at = (r: number, c: number) => depth[r * ACROSS + c];
  expect(at(DOWN - 1, 36)).toBeGreaterThan(.8);
  expect(at(0, 0)).toBeLessThan(.1);
  // No step anywhere: a step would make the edge ripple when the shoe turns.
  for (let r = 0; r < DOWN; r++) for (let c = 1; c < ACROSS; c++) expect(Math.abs(at(r, c) - at(r, c - 1))).toBeLessThan(.09);
  const mesh = reliefMesh(depth, 1, .6, .6, .2);
  expect(mesh[0]).toBeCloseTo(-.5); expect(mesh[1]).toBeCloseTo(.6);
});
