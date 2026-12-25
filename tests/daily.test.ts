import { expect, it } from 'vitest';
import { dailyOffset, dailyOutfits } from '../src/daily';
import { DEMO_ITEMS, emptyData } from '../src/domain';
const from = new Date(2026, 11, 25, 15, 30);
it('plans one outfit per day, changing at midnight', () => {
  const days = dailyOutfits({ ...emptyData(), items: DEMO_ITEMS }, from);
  expect(days).toHaveLength(7);
  expect(days[0].date).toBe(from);
  expect(days[1].date).toEqual(new Date(2026, 11, 26));
  expect(new Set(days.map(day => day.outfit.id)).size).toBe(7);
  expect(days.every(day => day.items.length === day.outfit.itemIds.length)).toBe(true);
});
it('keeps the same outfit all day and moves on the next day', () => {
  expect(dailyOffset(new Date(2026, 11, 25, 0, 1))).toBe(dailyOffset(new Date(2026, 11, 25, 23, 59)));
  expect(dailyOffset(new Date(2026, 11, 26))).toBe((dailyOffset(from) + 1) % 7);
});
it('returns nothing without a complete outfit', () => { expect(dailyOutfits({ ...emptyData(), items: DEMO_ITEMS.slice(0, 3) }, from)).toEqual([]); });
