import { expect, it, vi } from 'vitest';
vi.mock('../src/cutout', () => ({})); vi.mock('../src/local-analysis', () => ({}));
import { DEMO_ITEMS, Garment } from '../src/domain';
import { lookAt, newcomers } from '../src/newcomers';

const own = (id: string, more: Partial<Garment> = {}): Garment => ({ ...DEMO_ITEMS[0], id, demo: undefined, art: undefined, image: 'x', studio: true, ...more });
it('tags what came in during this visit and nothing on the next one', () => {
  const start = [own('old'), own('waiting', { studio: undefined })], before = lookAt(start);
  expect([...newcomers(start, before)]).toEqual([]);
  const now = [own('old', { name: 'edited' }), own('waiting'), own('added', { studio: undefined }), DEMO_ITEMS[1]];
  expect([...newcomers(now, before)]).toEqual(['waiting', 'added']);
  expect(newcomers(now, lookAt(now)).size).toBe(0);
  expect(newcomers(now).size).toBe(0);
});
