import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_ANALYSIS_URL } from './analysis-config';
import { Forecast } from './day-planner';
import type { Place } from './cities';

const PREFIX = 'kombiqo-weather:', KEEP = 12, NEW = 3 * 3600000;
const keyOf = (place: Pick<Place, 'lat' | 'lon'>) => `${place.lat},${place.lon}`;
// What this phone fetched last, by place. It is read once behind the start picture, so that no page ever waits for the weather.
const kept = new Map<string, Forecast>(), asking = new Map<string, Promise<Forecast>>(), told = new Set<() => void>();
let loading: Promise<void> | undefined;

const usable = (value: any): value is Forecast => Array.isArray(value?.hours) && value.hours.length > 0 && Number.isFinite(Date.parse(value.expiresAt)) && Number.isFinite(Date.parse(value.fetchedAt))
  && value.hours.every((hour: any) => Number.isFinite(hour?.temperature) && Number.isFinite(hour.wind) && Number.isFinite(Date.parse(hour.time)) && typeof hour.rain === 'boolean');
export function loadWeather(): Promise<void> {
  return loading ??= (async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(PREFIX));
    for (const [key, text] of await AsyncStorage.multiGet(keys)) {
      const at = key.slice(PREFIX.length), [lat, lon] = at.split(',').map(Number);
      try { const found = JSON.parse(text ?? 'null'); if (usable(found) && !kept.has(at)) kept.set(at, { ...found, lat, lon }); } catch { /* One broken forecast must not cost the others. */ }
    }
  })().catch(() => {});
}
export function forgetWeather() { kept.clear(); }
/** The last forecast this phone fetched for a place, at once and without a connection. It counts until its last hour has passed; `fetchedAt` says how old it is. */
export function lastWeather(place: Pick<Place, 'lat' | 'lon'>): Forecast | undefined {
  const found = kept.get(keyOf(place));
  return found && Date.parse(found.hours[found.hours.length - 1].time) > Date.now() ? found : undefined;
}
/** Calls `tell` whenever a newer forecast arrived, whoever asked for it. */
export function onWeather(tell: () => void) { told.add(tell); return () => { told.delete(tell); }; }

const current = (found?: Forecast) => !!found && Date.parse(found.expiresAt) > Date.now() && Math.abs(Date.now() - Date.parse(found.fetchedAt)) < NEW;
/** Makes sure the newest forecast of a place is here. It fails without a connection: then `lastWeather` still has the earlier one. */
export async function fetchWeather(place: Place): Promise<Forecast> {
  await loadWeather();
  const at = keyOf(place), found = lastWeather(place);
  if (found && current(found)) return found;
  if (!asking.has(at)) asking.set(at, renew(place).finally(() => asking.delete(at)));
  return asking.get(at)!;
}
async function renew(place: Place): Promise<Forecast> {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 10000);
  try {
    // The name helps a service that is older than this app; the phone's own place goes without one.
    const query = `${place.here ? '' : `city=${encodeURIComponent(place.name)}&`}lat=${place.lat}&lon=${place.lon}`;
    const response = await fetch(`${DEFAULT_ANALYSIS_URL.replace(/\/analyze$/, '/weather')}?${query}`, { signal: controller.signal });
    if (!response.ok) throw new Error('Hava bilgisi alınamadı.');
    const result: unknown = await response.json();
    if (!usable(result)) throw new Error('Hava verisi doğrulanamadı.');
    const forecast = { ...result, lat: place.lat, lon: place.lon }, at = keyOf(place);
    kept.set(at, forecast);
    await AsyncStorage.setItem(PREFIX + at, JSON.stringify(result)).then(tidy).catch(() => {});
    told.forEach(tell => tell());
    return forecast;
  } finally { clearTimeout(timer); }
}
/** Someone who travels leaves a forecast behind at every stop: the oldest ones go. */
async function tidy() {
  const old = [...kept].sort(([, a], [, b]) => Date.parse(b.fetchedAt) - Date.parse(a.fetchedAt)).slice(KEEP).map(([at]) => at);
  old.forEach(at => kept.delete(at));
  if (old.length) await AsyncStorage.multiRemove(old.map(at => PREFIX + at));
}
/**
 * Whether the service can answer for any place, not only for the cities it has always known. Asked with a fixed point in Ankara,
 * so that nobody is asked for their location while it would bring no weather. Once it answered, that is known for good.
 */
const ANYWHERE: Place = { name: '', lat: 39.95, lon: 32.85, here: true };
export const anyPlaceWorks = async () => { await loadWeather(); return !!lastWeather(ANYWHERE) || fetchWeather(ANYWHERE).then(() => true, () => false); };
