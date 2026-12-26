import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-ignore server module is plain JavaScript
import { clientLimit, compactForecast, placeAsked, weatherResponse } from '../server/weather.mjs';
import { CITIES } from '../src/cities';

function storage() {
  const values = new Map<string, any>();
  const store = {
    values, get: async (key: string) => values.get(key), put: async (key: string, value: unknown) => { values.set(key, value); }, delete: async (keys: string[]) => { keys.forEach(key => values.delete(key)); },
    list: async ({ prefix, startAfter = '', limit }: { prefix: string; startAfter?: string; limit: number }) => new Map([...values].filter(([key]) => key.startsWith(prefix) && key > startAfter).sort(([a], [b]) => a < b ? -1 : 1).slice(0, limit)),
    transaction: async (fn: (tx: unknown) => unknown): Promise<unknown> => fn(store),
  };
  return store;
}
const body = { properties: { timeseries: [{ time: '2026-09-18T17:00:00Z', data: { instant: { details: { air_temperature: 18, wind_speed: 3 } }, next_1_hours: { details: { precipitation_amount: 1 } } } }] } };
const ask = (query: string, client = 'a') => new Request(`https://internal/weather?${query}`, { headers: { 'X-Client': client } });
const upstream = () => vi.fn(async (_url: any, _init?: any) => Response.json(body, { headers: { Expires: new Date(Date.now() + 1800000).toUTCString(), 'Last-Modified': 'Sat, 26 Dec 2026 10:00:00 GMT' } }));
afterEach(() => { vi.useRealTimers(); });

it('normalizes weather without manufacturing a temperature', () => { expect(compactForecast(body, Date.now(), '2026-09-19').hours[0].rain).toBe(true); expect(() => compactForecast({}, Date.now(), '')).toThrow(); });
it('has all 81 provinces inside Turkey, each once', () => {
  expect(CITIES).toHaveLength(81); expect(new Set(CITIES.map(city => city.name)).size).toBe(81); expect(new Set(CITIES.map(city => `${city.lat},${city.lon}`)).size).toBe(81);
  for (const { name, lat, lon } of CITIES) { expect(lat > 35.8 && lat < 42.2, name).toBe(true); expect(lon > 25.6 && lon < 44.9, name).toBe(true); }
});
describe('weather service', () => {
  it('answers for any place and still knows the names older apps send', () => {
    expect(placeAsked('https://x/weather?city=Ankara')).toEqual([39.93, 32.86]);
    expect(placeAsked('https://x/weather?city=Kayseri&lat=38.734567&lon=35.49')).toEqual([38.73, 35.49]);
    expect(placeAsked('https://x/weather?lat=-33.85&lon=151.2')).toEqual([-33.85, 151.2]);
    for (const query of ['city=unknown', 'lat=91&lon=0', 'lat=40', 'lat=&lon=', 'lat=NaN&lon=3', 'city=Ankara&lat=1e1&lon=3', '']) expect(placeAsked(`https://x/weather?${query}`), query).toBeUndefined();
  });
  it('keeps a forecast until it runs out, then asks only for changes', async () => {
    vi.useFakeTimers(); vi.setSystemTime('2026-12-26T12:00:00Z');
    const db = storage(), get = upstream();
    expect((await weatherResponse(ask('city=Ankara'), db, get)).status).toBe(200);
    expect((await weatherResponse(ask('lat=39.93&lon=32.86'), db, get)).status).toBe(200); expect(get).toHaveBeenCalledTimes(1);
    vi.setSystemTime('2026-12-26T12:31:00Z');
    get.mockImplementationOnce(async () => new Response(null, { status: 304 }));
    const data = await (await weatherResponse(ask('city=Ankara'), db, get)).json();
    expect(get.mock.calls[1][1].headers['If-Modified-Since']).toBe('Sat, 26 Dec 2026 10:00:00 GMT'); expect(data.fetchedAt).toBe('2026-12-26T12:31:00.000Z'); expect(data.hours).toHaveLength(1);
  });
  it('gives the last forecast when no new one can be had, but not for ever', async () => {
    vi.useFakeTimers(); vi.setSystemTime('2026-12-26T06:00:00Z');
    const db = storage(), get = upstream(); await weatherResponse(ask('city=Ankara'), db, get);
    vi.setSystemTime('2026-12-26T09:00:00Z'); get.mockImplementation(async () => new Response('', { status: 500 }));
    const old = await weatherResponse(ask('city=Ankara'), db, get), data = await old.json();
    expect(old.status).toBe(200); expect(data.fetchedAt).toBe('2026-12-26T06:00:00.000Z'); expect(data.expiresAt).toBe('2026-12-26T09:10:00.000Z');
    await weatherResponse(ask('city=Ankara'), db, get); expect(get).toHaveBeenCalledTimes(2);
    vi.setSystemTime('2026-12-26T19:00:00Z'); expect((await weatherResponse(ask('city=Ankara'), db, get)).status).toBe(503);
  });
  it('stops at the daily limits', async () => {
    const db = storage(), get = upstream(), one = clientLimit(1);
    expect((await weatherResponse(ask('lat=40&lon=30'), db, get, one)).status).toBe(200);
    expect((await weatherResponse(ask('lat=40&lon=30'), db, get, one)).status).toBe(200);
    expect((await weatherResponse(ask('lat=41&lon=30'), db, get, one)).status).toBe(429);
    expect((await weatherResponse(ask('lat=41&lon=30', 'b'), db, get, one)).status).toBe(200);
    await db.put('weather-budget', { day: new Date().toISOString().slice(0, 10), count: 20000 });
    expect((await weatherResponse(ask('lat=42&lon=30'), db, get)).status).toBe(429); expect(get).toHaveBeenCalledTimes(2);
  });
  it('forgets places nobody asks about any more', async () => {
    const db = storage(); db.values.set('weather:Bursa', { data: { fetchedAt: '2026-01-01T00:00:00Z' } }); db.values.set('count:cloudflare', { day: 'x' });
    await weatherResponse(ask('city=Ankara'), db, upstream());
    expect([...db.values.keys()].sort()).toEqual(['count:cloudflare', 'weather-budget', 'weather:39.93,32.86']); expect(db.values.get('weather-budget').count).toBe(1);
  });
});
