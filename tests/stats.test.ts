import { expect, it } from 'vitest';
import { DEMO_ITEMS, Garment } from '../src/domain';
import { wardrobeStats } from '../src/stats';
const own = (id: string, extra: Partial<Garment>): Garment => ({ ...DEMO_ITEMS[0], id, name: id, demo: undefined, ...extra });
it('summarises only the person\'s own pieces', () => {
  const stats = wardrobeStats([...DEMO_ITEMS, own('a', { wearCount: 2 }), own('b', { wearCount: 5, colorName: 'Siyah' }), own('c', { category: 'Altlar' })]);
  expect(stats).toMatchObject({ total: 3, worn: 2 });
  expect(stats.mostWorn.map(item => item.id)).toEqual(['b', 'a']);
  expect(stats.unworn.map(item => item.id)).toEqual(['c']);
  expect(stats.colors.map(({ label, count }) => [label, count])).toEqual([['Beyaz', 2], ['Siyah', 1]]);
  expect(stats.categories).toEqual([{ label: 'Üstler', count: 2 }, { label: 'Altlar', count: 1 }]);
});
it('stays empty for a sample wardrobe', () => { expect(wardrobeStats(DEMO_ITEMS)).toMatchObject({ total: 0, colors: [], mostWorn: [] }); });
