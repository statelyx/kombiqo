import { expect, it } from 'vitest';
import { dailyOutfits } from '../src/daily';
import { DEMO_ITEMS, emptyData } from '../src/domain';
import type { Forecast } from '../src/day-planner';
const now = new Date('2099-12-25T09:30:00+03:00');
const data = { ...emptyData(), items: DEMO_ITEMS.map(item => ({ ...item, occasions: ['Günlük' as const] })) };
const forecast = (temperature: number, rain: boolean, hours = 48): Forecast => ({ fetchedAt: now.toISOString(), expiresAt: '2099-12-25T12:00:00Z', hours: Array.from({ length: hours }, (_, i) => ({ time: new Date(Date.parse('2099-12-25T09:00:00+03:00') + i * 3600000).toISOString(), temperature: temperature + (i % 3), wind: 2, rain })) });

it('plans one outfit per day, changing at midnight', () => {
  const days = dailyOutfits(data, now);
  expect(days).toHaveLength(7);
  expect(days[0].date).toBe(now);
  expect(days[1].date).toEqual(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  expect(new Set(days.map(day => day.outfit.id)).size).toBe(7);
  expect(days.every(day => !day.weather)).toBe(true);
});
it('adds a layer on a cold day and says what the weather is', () => {
  const [today] = dailyOutfits({ ...data, weatherCity: 'Ankara' }, now, forecast(4, true), 1);
  expect(today.items.some(item => item.category === 'Dış giyim')).toBe(true);
  expect(today.weather).toMatchObject({ label: 'Ankara 4° / 6°, yağışlı', temperature: '4° / 6°', rain: true, low: 4, wind: 2 });
});
it('uses weather only for the days the forecast covers', () => {
  const days = dailyOutfits({ ...data, weatherCity: 'Ankara' }, now, forecast(25, false));
  expect(days.map(day => !!day.weather)).toEqual([true, true, false, false, false, false, false]);
});
it('ignores the forecast until a city is chosen, and does not repeat a passed outfit', () => {
  expect(dailyOutfits(data, now, forecast(4, true), 1)[0].weather).toBeUndefined();
  const cold = { ...data, weatherCity: 'Ankara' };
  const first = dailyOutfits(cold, now, forecast(4, true), 1)[0].outfit.id;
  expect(dailyOutfits({ ...cold, rejected: [first] }, now, forecast(4, true), 1)[0].outfit.id).not.toBe(first);
});
it('returns nothing without a complete outfit', () => { expect(dailyOutfits({ ...data, items: DEMO_ITEMS.slice(0, 3) }, now)).toEqual([]); });
it('still knows the weather an hour before midnight', () => {
  const late = new Date('2099-12-25T23:33:00+03:00');
  const night: Forecast = { fetchedAt: late.toISOString(), expiresAt: '2099-12-25T21:30:00Z', hours: Array.from({ length: 48 }, (_, i) => ({ time: new Date(Date.parse('2099-12-25T23:00:00+03:00') + i * 3600000).toISOString(), temperature: 9, wind: 2, rain: true })) };
  const [today] = dailyOutfits({ ...data, weatherCity: 'İstanbul' }, late, night, 1);
  expect(today.weather).toMatchObject({ temperature: '9°', rain: true });
});

it('shows newer weather but keeps the outfit that was chosen while the person looks at it', () => {
  const place = { ...data, weatherCity: 'Ankara' }, cold = forecast(4, true), warm = forecast(27, false), later = new Date(now.getTime() + 2 * 3600000);
  const before = dailyOutfits(place, now, { ...cold, chosenWith: { forecast: cold, at: +now } }), after = dailyOutfits(place, later, { ...warm, chosenWith: { forecast: cold, at: +now } });
  expect(after.map(day => day.outfit.id)).toEqual(before.map(day => day.outfit.id));
  expect(after[0].weather?.low).toBeGreaterThan(20); expect(after[0].chosenFor?.low).toBeLessThan(10);
  expect(dailyOutfits(place, later, warm)[0].outfit.id).not.toBe(before[0].outfit.id);
});
