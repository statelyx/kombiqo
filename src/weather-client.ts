import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_ANALYSIS_URL } from './analysis-config';
import { Forecast } from './day-planner';
import type { Place } from './cities';

const PREFIX = 'kombiqo-weather:', SERVE_OLD = 12 * 3600000, KEEP = 12;
/** What this phone fetched last, while that still says something about now. */
export async function lastWeather(place: Place): Promise<Forecast | undefined> {
  try {
    const found = JSON.parse(await AsyncStorage.getItem(`${PREFIX}${place.lat},${place.lon}`) ?? 'null') as Forecast | null;
    if (!found || !Array.isArray(found.hours) || !(Date.now() - Date.parse(found.fetchedAt) < SERVE_OLD)) return undefined;
    return { ...found, lat: place.lat, lon: place.lon, expiresAt: new Date(Math.max(Date.now() + 600000, Date.parse(found.expiresAt))).toISOString() };
  } catch { return undefined; }
}
/** The current forecast of a place. Without a connection, the one this phone fetched in the last hours. */
export async function fetchWeather(place: Place): Promise<Forecast> {
  const key = `${PREFIX}${place.lat},${place.lon}`, at = { lat: place.lat, lon: place.lon };
  let cached: Forecast | undefined;
  try { const found = JSON.parse(await AsyncStorage.getItem(key) ?? 'null'); if (found && Array.isArray(found.hours)) cached = { ...found, ...at }; } catch { /* A cache failure must not block the forecast. */ }
  if (cached && Date.parse(cached.expiresAt) > Date.now()) return cached;
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 10000);
  try {
    // The name helps a service that is older than this app; the phone's own place goes without one.
    const query = `${place.here ? '' : `city=${encodeURIComponent(place.name)}&`}lat=${place.lat}&lon=${place.lon}`;
    const response = await fetch(`${DEFAULT_ANALYSIS_URL.replace(/\/analyze$/, '/weather')}?${query}`, { signal: controller.signal });
    if (!response.ok) throw new Error('Hava bilgisi alınamadı. Koşulları elle seçebilirsin.');
    const result = await response.json() as Forecast;
    if (!Array.isArray(result.hours) || !result.hours.length || !Number.isFinite(Date.parse(result.expiresAt)) || !result.hours.every(h => Number.isFinite(h.temperature) && Number.isFinite(h.wind) && Number.isFinite(Date.parse(h.time)) && typeof h.rain === 'boolean')) throw new Error('Hava verisi doğrulanamadı.');
    await AsyncStorage.setItem(key, JSON.stringify(result)).then(() => tidy(key)).catch(() => {});
    return { ...result, ...at };
  } catch (error) {
    if (cached && Date.now() - Date.parse(cached.fetchedAt) < SERVE_OLD) return { ...cached, expiresAt: new Date(Date.now() + 600000).toISOString() };
    throw error;
  } finally { clearTimeout(timer); }
}
/** Someone who travels leaves a forecast behind at every stop. */
async function tidy(current: string) {
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(PREFIX));
  if (keys.length > KEEP) await AsyncStorage.multiRemove(keys.filter(key => key !== current));
}
/**
 * Whether the service can answer for any place, not only for the cities it has always known. Asked with a fixed point in Ankara,
 * so that nobody is asked for their location while it would bring no weather.
 */
export const anyPlaceWorks = () => fetchWeather({ name: '', lat: 39.95, lon: 32.85, here: true }).then(() => true, () => false);
