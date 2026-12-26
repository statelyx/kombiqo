import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { CITIES, Place } from './cities';

const KEY = 'kombiqo-places', KEEP = 10, FRESH = 20 * 60000, USABLE = 10 * 24 * 3600000;
type Kept = { at: number; places: Place[] };
let kept: Kept = { at: 0, places: [] }, loading: Promise<void> | undefined;

/** Why the phone's own place is not known: the person said no, or the phone could not tell. */
export class PlaceError extends Error { constructor(readonly reason: 'denied' | 'unknown') { super(reason); } }

/** About five kilometres exact. That is enough for the weather, and it is all that ever leaves the phone. */
export const coarse = (value: number) => Number((Math.round(value * 20) / 20).toFixed(2));
const isPlace = (value: any): value is Place => typeof value?.name === 'string' && Number.isFinite(value.lat) && Number.isFinite(value.lon);
export function loadPlaces(): Promise<void> {
  return loading ??= AsyncStorage.getItem(KEY).then(text => { const value = JSON.parse(text ?? 'null'); if (Array.isArray(value?.places)) kept = { at: Number(value.at) || 0, places: value.places.filter(isPlace) }; }).catch(() => {});
}
export async function forgetPlaces() { kept = { at: 0, places: [] }; await AsyncStorage.removeItem(KEY).catch(() => {}); }
/** A province, or a place the phone was at lately: a plan made there keeps its weather after the person moved on. */
export const placeNamed = (name?: string): Place | undefined => name ? CITIES.find(city => city.name === name) ?? kept.places.find(place => place.name === name) : undefined;
/** Where the phone last was. The page names the place, so an earlier one misleads nobody while the phone looks where it is now. */
export const lastHere = (now = Date.now()): Place | undefined => now - kept.at < USABLE ? kept.places[0] : undefined;
export const justLocated = (now = Date.now()) => now - kept.at < FRESH && kept.places.length > 0;

function nearest(lat: number, lon: number) {
  const away = (city: Place) => (city.lat - lat) ** 2 + ((city.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2;
  const city = CITIES.reduce((best, entry) => away(entry) < away(best) ? entry : best);
  return away(city) < 1.5 ? city.name : undefined;
}
async function nameOf(lat: number, lon: number): Promise<string> {
  const found = await soon(Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }), 6000).catch(() => undefined), at = found?.[0];
  // The central district of many provinces is simply called "Merkez".
  const name = [at?.subregion, at?.city, at?.region].find(value => value?.trim() && !/^merkez$/i.test(value.trim()));
  return (name?.trim() ?? nearest(lat, lon) ?? 'Bulunduğun yer').slice(0, 40);
}
function soon<V>(work: Promise<V>, ms: number): Promise<V> {
  return new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new PlaceError('unknown')), ms); work.then(resolve, reject).finally(() => clearTimeout(timer)); });
}
/** The system's question alone; finding the place may take a while and can follow later. */
export const allowLocation = () => Location.requestForegroundPermissionsAsync().then(answer => answer.granted, () => false);
/** Finds the phone. Only `ask` may bring up the system's question; otherwise an earlier answer counts. */
export async function locate(ask = false): Promise<Place> {
  await loadPlaces();
  const permission = await (ask ? Location.requestForegroundPermissionsAsync() : Location.getForegroundPermissionsAsync());
  if (!permission.granted) throw new PlaceError('denied');
  // A position from the last minutes is there at once.
  const position = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60000 }).catch(() => null) ?? await soon(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 12000).catch(() => Location.getLastKnownPositionAsync({ maxAge: 6 * 3600000 }).catch(() => null));
  if (!position) throw new PlaceError('unknown');
  const lat = coarse(position.coords.latitude), lon = coarse(position.coords.longitude), before = kept.places[0];
  const name = before?.lat === lat && before.lon === lon ? before.name : await nameOf(lat, lon), place: Place = { name, lat, lon, here: true };
  kept = { at: Date.now(), places: [place, ...kept.places.filter(entry => entry.name !== name)].slice(0, KEEP) };
  await AsyncStorage.setItem(KEY, JSON.stringify(kept)).catch(() => {});
  return place;
}
