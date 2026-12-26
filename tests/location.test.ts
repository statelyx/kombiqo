import { beforeEach, expect, it, vi } from 'vitest';

const store = new Map<string, string>(), phone = { granted: true, at: { latitude: 40.98765, longitude: 29.02468 } as any, names: [{ subregion: 'Kadıköy', city: 'İstanbul' }] as any };
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async (key: string) => store.get(key) ?? null, setItem: async (key: string, value: string) => { store.set(key, value); }, removeItem: async (key: string) => { store.delete(key);  }, multiGet: async (keys: string[]) => keys.map(key => [key, store.get(key) ?? null]), getAllKeys: async () => [...store.keys()], multiRemove: async (keys: string[]) => { keys.forEach(key => store.delete(key)); } } }));
const ask = vi.fn(async () => ({ granted: phone.granted }));
vi.mock('expo-location', () => ({ Accuracy: { Low: 2 }, requestForegroundPermissionsAsync: () => ask(), getForegroundPermissionsAsync: async () => ({ granted: phone.granted }), getCurrentPositionAsync: async () => { if (!phone.at) throw new Error('no fix'); return { coords: phone.at }; }, getLastKnownPositionAsync: async () => null, reverseGeocodeAsync: async () => { if (!phone.names) throw new Error('offline'); return phone.names; } }));
const hours = [{ time: '2026-12-26T12:00:00Z', temperature: 9, wind: 2, rain: false }];
const load = async () => ({ ...await import('../src/location'), ...await import('../src/weather-client') });
beforeEach(() => { vi.resetModules(); vi.useRealTimers(); store.clear(); ask.mockClear(); Object.assign(phone, { granted: true, at: { latitude: 40.98765, longitude: 29.02468 }, names: [{ subregion: 'Kadıköy', city: 'İstanbul' }] }); });

it('keeps and sends only a rough position, without a name', async () => {
  const { locate, fetchWeather } = await load(), place = await locate(true);
  expect(place).toEqual({ name: 'Kadıköy', lat: 41, lon: 29, here: true });
  expect([...store.values()].join()).not.toContain('40.98'); expect([...store.values()].join()).not.toContain('29.02');
  const get = vi.fn(async (_url: string, _init?: unknown) => Response.json(forecast(0))); vi.stubGlobal('fetch', get);
  expect(await fetchWeather(place)).toMatchObject({ lat: 41, lon: 29 }); expect(get.mock.calls[0][0]).toMatch(/\/weather\?lat=41&lon=29$/);
});
it('asks for permission only when the person chose it', async () => {
  const { locate } = await load(); await locate(); expect(ask).not.toHaveBeenCalled();
  phone.granted = false; await expect(locate(true)).rejects.toMatchObject({ reason: 'denied' }); expect(ask).toHaveBeenCalledTimes(1);
});
it('names the place sensibly and remembers it for plans', async () => {
  const { locate, placeNamed, lastHere } = await load();
  phone.names = [{ subregion: 'Merkez', city: 'Merkez', region: 'Rize' }]; phone.at = { latitude: 41.02, longitude: 40.52 }; expect((await locate()).name).toBe('Rize');
  phone.names = undefined; phone.at = { latitude: 38.7, longitude: 35.5 }; expect((await locate()).name).toBe('Kayseri');
  phone.at = { latitude: 48.85, longitude: 2.35 }; expect((await locate()).name).toBe('Bulunduğun yer');
  phone.names = [{ subregion: 'Bodrum' }]; phone.at = { latitude: 37.03, longitude: 27.43 }; await locate();
  phone.names = [{ subregion: 'Urla' }]; phone.at = { latitude: 38.32, longitude: 26.77 }; await locate();
  expect(lastHere()?.name).toBe('Urla'); expect(placeNamed('Bodrum')).toMatchObject({ lat: 37.05, lon: 27.45 }); expect(placeNamed('Van')).toMatchObject({ lat: 38.49 });
  phone.at = null; await expect(locate()).rejects.toMatchObject({ reason: 'unknown' });
});
const place = { name: 'Van', lat: 38.49, lon: 43.38 }, HOUR = 3600000;
const forecast = (ago: number, length = 200) => ({ hours: Array.from({ length }, (_, i) => ({ ...hours[0], time: new Date(Date.now() - ago + i * HOUR).toISOString() })), fetchedAt: new Date(Date.now() - ago).toISOString(), expiresAt: new Date(Date.now() - ago + 1800000).toISOString() });
it('has the last forecast at once without a connection, however old, until its hours have passed', async () => {
  vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
  store.set('kombiqo-weather:38.49,43.38', JSON.stringify(forecast(50 * HOUR))); store.set('kombiqo-weather:1,1', JSON.stringify(forecast(50 * HOUR, 20))); store.set('kombiqo-weather:2,2', '{broken');
  const { loadWeather, lastWeather, fetchWeather } = await load(); await loadWeather();
  expect(lastWeather(place)).toMatchObject({ lat: 38.49, lon: 43.38 }); expect(lastWeather({ lat: 1, lon: 1 })).toBeUndefined(); expect(lastWeather({ lat: 2, lon: 2 })).toBeUndefined();
  await expect(fetchWeather(place)).rejects.toThrow(); expect(lastWeather(place)).toBeDefined();
});
it('renews an old forecast once for everybody who asks, and tells them', async () => {
  store.set('kombiqo-weather:38.49,43.38', JSON.stringify(forecast(50 * HOUR)));
  const get = vi.fn(async () => Response.json(forecast(0))), tell = vi.fn(); vi.stubGlobal('fetch', get);
  const { lastWeather, fetchWeather, onWeather } = await load(); onWeather(tell);
  await Promise.all([fetchWeather(place), fetchWeather(place)]); expect(get).toHaveBeenCalledTimes(1); expect(tell).toHaveBeenCalledTimes(1);
  expect(Date.now() - Date.parse(lastWeather(place)!.fetchedAt)).toBeLessThan(5000); await fetchWeather(place); expect(get).toHaveBeenCalledTimes(1);
});
