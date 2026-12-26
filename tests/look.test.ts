import { expect, it } from 'vitest';
import { dailyLooks } from '../src/daily';
import type { Forecast } from '../src/day-planner';
import { DEMO_ITEMS, emptyData } from '../src/domain';
import { advice, coatFor, lookFor, shoesFor, tone } from '../src/look';

const pick = (...ids: string[]) => ids.map(id => DEMO_ITEMS.find(item => item.id === id)!);
const cold = { low: 9, rain: true, wind: 3 };

it('turns a rainy 9 degree day into tones, a boot and a waterproof coat', () => {
  expect(lookFor(pick('demo-3', 'demo-5', 'demo-8'), 'Günlük', 0, cold).map(row => row.text)).toEqual(['Beyaz kalın üst', 'Siyah alt', 'Su geçirmez bot', 'Su geçirmez mont']);
});
it('names light and dark tones', () => {
  expect(tone({ colorName: 'Gri', color: '#4A4A4A' })).toBe('Koyu gri');
  expect(tone({ colorName: 'Mavi', color: '#A9C4DA' })).toBe('Açık mavi');
  expect(tone({ colorName: 'Siyah', color: '#555555' })).toBe('Siyah');
});
it('never suggests a waterproof piece on a dry day', () => {
  for (let low = -15; low <= 40; low++) for (const wind of [0, 12]) {
    expect(shoesFor({ low, rain: false, wind }, 'Günlük') + coatFor({ low, rain: false, wind })).not.toMatch(/Su geçirmez|ağmurluk/);
    expect(shoesFor({ low, rain: true, wind }, 'İş')).toMatch(/Su geçirmez/);
  }
  expect(coatFor({ low: 28, rain: false, wind: 1 })).toBe('Mont gerekmez');
});
it('uses one row for a dress', () => {
  const dress = { ...DEMO_ITEMS[0], category: 'Elbiseler' as const, colorName: 'Siyah', color: '#343432' };
  expect(lookFor([dress], 'Davet', 0, { low: 20, rain: false, wind: 1 }).map(row => row.text)).toEqual(['Siyah ince elbise', 'Loafer', 'İnce hırka']);
});
it('works from the weather alone, and says nothing without weather or outfit', () => {
  const now = new Date('2099-12-25T09:30:00+03:00');
  const forecast: Forecast = { fetchedAt: now.toISOString(), expiresAt: '2099-12-25T12:00:00Z', hours: Array.from({ length: 48 }, (_, i) => ({ time: new Date(Date.parse('2099-12-25T09:00:00+03:00') + i * 3600000).toISOString(), temperature: 9, wind: 2, rain: true })) };
  const days = dailyLooks({ ...emptyData(), weatherCity: 'Ankara' }, now, forecast);
  expect(days[0].look.map(row => row.slot)).toEqual(['Üst', 'Alt', 'Ayakkabı', 'Mont']);
  expect(days[0].look[0].text).not.toBe(days[1].look[0].text);
  expect(days[6]).toMatchObject({ look: [], weather: undefined });
});
it('gives advice about the clothes that are shown, not about others', () => {
  const at = (low: number, rain = false) => ({ low, rain, wind: 2, temperature: `${low}°` }), named = (name: string) => DEMO_ITEMS.find(item => item.name === name)!;
  const blazer = named('Lacivert blazer'), coat = named('Camel yün palto'), loafer = named('Siyah loafer');
  expect(advice([blazer, loafer], at(7))).toBe('Hava 7°. Dışarıda uzun kalacaksan üstüne bir mont al.');
  expect(advice([coat, loafer], at(7))).toBe('Hava 7°, bu kombin ona göre seçildi.');
  expect(advice([loafer], at(7))).toBe('Hava 7°. Yanına mont al.'); expect(advice([loafer], at(26))).toBe('Hava 26°, bu kombin ona göre seçildi.');
  expect(advice([coat, loafer], at(24), { low: 4 })).toMatch(/önceki tahmine/); expect(advice([coat, loafer], at(7), { low: 6 })).toMatch(/ona göre seçildi/);
  expect(advice([coat, loafer], at(7, true))).toMatch(/şemsiyeni/); expect(advice([coat], undefined)).toBe('');
  for (let low = -10; low < 35; low++) expect(advice([blazer, loafer], at(low))).not.toMatch(/sneaker|bot/);
});
