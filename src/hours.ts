import type { Forecast } from './day-planner';
import { turkeyDate } from './turkey-date';

export type Hour = { time: number; hour: number; date: string; temperature: number; rain: boolean; night: boolean };
/**
 * The forecast hour by hour, Turkey time, from the current hour on. After about two days it comes in steps of six hours:
 * the temperature between two of them is drawn as a straight line, and the rain of a step holds until the next one.
 */
export function hoursFrom(forecast: Forecast | undefined, now = Date.now(), count = 24): Hour[] {
  const known = (forecast?.hours ?? []).map(entry => ({ ...entry, at: Date.parse(entry.time) })), hours: Hour[] = [];
  for (let time = Math.floor(now / 3600000) * 3600000, i = 0; hours.length < count; time += 3600000) {
    while (i < known.length && known[i].at <= time) i++;
    const before = known[i - 1], after = known[i];
    // The forecast starts later than now, ends here, or has a hole.
    if (!before) { if (!after) break; if (after.at - time > 6 * 3600000) break; continue; }
    if (before.at !== time && (!after || after.at - before.at > 6 * 3600000)) break;
    const temperature = before.at === time ? before.temperature : before.temperature + (after.temperature - before.temperature) * (time - before.at) / (after.at - before.at);
    hours.push({ time, hour: new Date(time + 10800000).getUTCHours(), date: turkeyDate(new Date(time)), temperature: Math.round(temperature), rain: before.rain, night: isNight(time, forecast) });
  }
  return hours;
}
/** When a forecast was fetched, in a few words, once it is old enough to matter. */
export function ageNote(fetchedAt: string | undefined, now = Date.now()): string {
  const at = Date.parse(fetchedAt ?? '');
  if (!(now - at > 3 * 3600000)) return '';
  const local = new Date(at + 10800000), clock = `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`, days = Math.round((Date.parse(turkeyDate(new Date(now))) - Date.parse(turkeyDate(new Date(at)))) / 86400000);
  return days > 1 ? `${local.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })} tahmini` : `${days ? 'Dün ' : ''}${clock} tahmini`;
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
/**
 * Whether the sun is down for most of the hour that begins at `time`. Clock hours alone showed a sun
 * at 18:00 in December. Without a place the middle of Turkey counts (39° N, 32° E), whose edges are off
 * by about half an hour.
 */
export function isNight(time: number, { lat = 39, lon = 32 }: { lat?: number; lon?: number } = {}): boolean {
  const middle = time + 1800000, date = new Date(middle), rad = Math.PI / 180;
  const day = (middle - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86400000, turn = 2 * Math.PI * (day - 81) / 365;
  const tilt = 23.44 * Math.sin(turn) * rad, equation = 9.87 * Math.sin(2 * turn) - 7.53 * Math.cos(turn) - 1.5 * Math.sin(turn);
  const solar = date.getUTCHours() + date.getUTCMinutes() / 60 + lon / 15 + equation / 60;
  const height = Math.sin(lat * rad) * Math.sin(tilt) + Math.cos(lat * rad) * Math.cos(tilt) * Math.cos((solar - 12) * 15 * rad);
  return height < Math.sin(-.833 * rad);
}

export type DayPart = { name: string; from: number; temperature: number; rain: boolean; night: boolean };
const PARTS: [number, string][] = [[5, 'Sabah'], [12, 'Öğle'], [17, 'Akşam'], [22, 'Gece']];
const partAt = (hour: number) => [...PARTS].reverse().find(([from]) => hour >= from)?.[1] ?? 'Gece';
/** The coming hours as morning, afternoon, evening and night. A part that is almost over, or barely begins, is left out. */
export function dayParts(hours: Hour[], count = 4): DayPart[] {
  const groups: Hour[][] = [];
  for (const hour of hours) { const last = groups[groups.length - 1]; if (last && partAt(last[0].hour) === partAt(hour.hour)) last.push(hour); else groups.push([hour]); }
  return groups.filter((group, i) => group.length > 1 || (i > 0 && i < groups.length - 1)).slice(0, count).map(group => ({
    name: partAt(group[0].hour), from: group[0].time, temperature: Math.round(group.reduce((sum, hour) => sum + hour.temperature, 0) / group.length),
    rain: group.some(hour => hour.rain), night: group.filter(hour => hour.night).length * 2 > group.length,
  }));
}
/** Nothing changes: then one sentence says more than a row of equal numbers. */
export const isSteady = (parts: DayPart[]) => !parts.length || parts.every(part => part.rain === parts[0].rain && Math.abs(part.temperature - parts[0].temperature) < 2);
/** The sign that goes with `outlook`: both look at the same hours, so a dry day never carries a rain cloud. */
export const skyOf = (hours: Hour[], rain = false): 'rainy' | 'moon' | 'partly-sunny' => (hours.length ? hours.slice(0, 14).some(hour => hour.rain) : rain) ? 'rainy' : hours[0]?.night ? 'moon' : 'partly-sunny';
