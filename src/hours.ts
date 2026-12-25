import type { Forecast } from './day-planner';
import { turkeyDate } from './turkey-date';

export type Hour = { time: number; hour: number; date: string; temperature: number; rain: boolean };
/** The forecast hour by hour, Turkey time, from the current hour on. */
export function hoursFrom(forecast: Forecast | undefined, now = Date.now(), count = 24): Hour[] {
  // The outfit does not listen to an expired forecast either; both must tell the same story.
  if (!forecast || Date.parse(forecast.expiresAt) <= now) return [];
  const start = Math.floor(now / 3600000) * 3600000;
  return forecast.hours.map(entry => ({ ...entry, at: Date.parse(entry.time) })).filter(entry => entry.at >= start).slice(0, count)
    .map(entry => ({ time: entry.at, hour: new Date(entry.at + 10800000).getUTCHours(), date: turkeyDate(new Date(entry.at)), temperature: Math.round(entry.temperature), rain: entry.rain }));
}
const two = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
/** What the next hours bring, in one sentence. */
export function outlook(hours: Hour[]): string {
  if (hours.length < 2) return '';
  const at = (hour: Hour) => `${hour.date === hours[0].date ? '' : 'yarın '}${two(hour.hour)}`;
  const day = hours.slice(0, 14), wet = day.findIndex(hour => hour.rain), dry = day.findIndex(hour => !hour.rain);
  if (wet === 0) return dry > 0 ? `Yağmur ${at(day[dry])} gibi diniyor.` : 'Yağmur gün boyu sürüyor.';
  if (wet > 0) return `Yağmur ${at(day[wet])} gibi başlıyor.`;
  const warm = day.reduce((best, hour) => hour.temperature > best.temperature ? hour : best), cold = day.reduce((best, hour) => hour.temperature < best.temperature ? hour : best);
  if (warm.temperature - cold.temperature < 3) return 'Yağış yok, hava pek değişmiyor.';
  return cold.time > warm.time ? `Yağış yok. En serin saat ${at(cold)}, ${cold.temperature}°.` : `Yağış yok. En sıcak saat ${at(warm)}, ${warm.temperature}°.`;
}
export const isNight = (hour: number) => hour < 7 || hour >= 19;
