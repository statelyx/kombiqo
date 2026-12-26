import { expect, it } from 'vitest';
import { ageNote, dayParts, hoursFrom, isNight, isSteady, outlook, skyOf } from '../src/hours';
const base = Date.parse('2026-12-25T06:00:00Z');
const forecast = (rain: (i: number) => boolean, temperature = (i: number) => 9) => ({ fetchedAt: '', expiresAt: '', hours: Array.from({ length: 40 }, (_, i) => ({ time: new Date(base + (i - 3) * 3600000).toISOString(), temperature: temperature(i - 3), wind: 1, rain: rain(i - 3) })) });
it('starts at the current hour in Turkey', () => { const hours = hoursFrom(forecast(() => false), base + 1800000); expect(hours).toHaveLength(24); expect(hours[0]).toMatchObject({ hour: 9, date: '2026-12-25' }); expect(hours[15]).toMatchObject({ hour: 0, date: '2026-12-26' }); });
it('says when rain starts or stops', () => {
  expect(outlook(hoursFrom(forecast(i => i > 5), base))).toBe('Yağmur 15:00 gibi başlıyor.'); expect(outlook(hoursFrom(forecast(i => i < 3), base))).toBe('Yağmur 12:00 gibi diniyor.');
  expect(outlook(hoursFrom(forecast(() => true), base))).toBe('Yağmur gün boyu sürüyor.'); expect(outlook(hoursFrom(forecast(() => false, i => 14 - Math.abs(i - 5)), base))).toMatch(/^Yağış yok/); expect(outlook([])).toBe('');
});
it('follows the sun through the seasons, not the clock', () => {
  const at = (time: string) => isNight(Date.parse(`${time}:00+03:00`));
  expect(['2026-12-26T18:00', '2026-12-26T06:00', '2026-06-21T22:00', '2026-06-21T03:00'].map(at)).toEqual([true, true, true, true]);
  expect(['2026-12-26T09:00', '2026-12-26T16:00', '2026-06-21T19:00', '2026-06-21T06:00'].map(at)).toEqual([false, false, false, false]);
});
it('follows the sun of the place the forecast is for', () => {
  // On 26 December the sun sets about 16:10 in Iğdır and 17:55 in Çanakkale, Turkey time.
  const at = Date.parse('2026-12-26T17:00:00+03:00'); expect(isNight(at, { lat: 39.92, lon: 44.05 })).toBe(true); expect(isNight(at, { lat: 40.16, lon: 26.41 })).toBe(false);
  expect(hoursFrom({ ...forecast(() => false), lat: 39.92, lon: 44.05 }, base).every(hour => typeof hour.night === 'boolean')).toBe(true);
});

it('fills the steps of six hours and stops at a hole', () => {
  const start = Date.parse('2026-12-26T12:00:00Z'), step = (i: number, temperature: number, rain = false) => ({ time: new Date(start + i * 3600000).toISOString(), temperature, wind: 1, rain });
  const hours = hoursFrom({ fetchedAt: '', expiresAt: '', hours: [step(0, 6), step(6, 12, true), step(12, 0), step(30, 9)] }, start + 3600000);
  expect(hours.map(hour => hour.temperature)).toEqual([7, 8, 9, 10, 11, 12, 10, 8, 6, 4, 2, 0]); expect(hours[5].rain && !hours[4].rain).toBe(true);
});
it('says how old a forecast is only when that matters', () => {
  const now = Date.parse('2026-12-26T18:00:00Z');
  expect(ageNote('2026-12-26T16:00:00Z', now)).toBe(''); expect(ageNote('2026-12-26T11:20:00Z', now)).toBe('14:20 tahmini');
  expect(ageNote('2026-12-25T15:40:00Z', now)).toBe('Dün 18:40 tahmini'); expect(ageNote('2026-12-23T15:40:00Z', now)).toBe('23 Aralık tahmini'); expect(ageNote(undefined, now)).toBe('');
});
it('tells the rest of the day in parts, and says when nothing changes', () => {
  const day = hoursFrom(forecast(i => i > 5 && i < 8, i => 6 + Math.min(6, Math.max(0, i))), base).slice(0, 18), parts = dayParts(day, 3);
  expect(parts.map(part => part.name)).toEqual(['Sabah', 'Öğle', 'Akşam']); expect(parts.map(part => part.rain)).toEqual([false, true, false]); expect(isSteady(parts)).toBe(false);
  expect(isSteady(dayParts(hoursFrom(forecast(() => false), base)))).toBe(true); expect(isSteady([])).toBe(true);
});
it('never shows a rain cloud over a dry outlook', () => {
  const dry = hoursFrom(forecast(() => false), base); expect(skyOf(dry, true)).not.toBe('rainy'); expect(skyOf([], true)).toBe('rainy'); expect(skyOf(hoursFrom(forecast(i => i > 5), base))).toBe('rainy');
});
