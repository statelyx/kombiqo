// Weather for every phone. MET Norway asks apps to come through one service of their own that keeps what it
// fetched, so phones never call it themselves: https://api.met.no/doc/TermsOfService
// App versions up to 1.9 send only a name; newer ones send the coordinates.
const cities = { 'İstanbul': [41.01, 28.98], 'Ankara': [39.93, 32.86], 'İzmir': [38.42, 27.14], 'Antalya': [36.9, 30.7], 'Bursa': [40.19, 29.06], 'Adana': [37, 35.32], 'Eskişehir': [39.77, 30.52], 'Konya': [37.87, 32.48], 'Gaziantep': [37.07, 37.38], 'Trabzon': [41, 39.72], 'Samsun': [41.29, 36.33], 'Erzurum': [39.9, 41.27] };
const PER_DAY = 20000; // Fetches from MET Norway for everybody together; answers from the store are not counted.
const PER_CLIENT = 1000; // Many phones share one address on a mobile network, so this only stops abuse.
const SERVE_OLD = 12 * 3600000, FORGET = 48 * 3600000, RETRY = 600000;

/** The place that is asked for, about one kilometre exact. Undefined when it is not a place. */
export function placeAsked(url) {
  const { searchParams } = new URL(url), named = cities[searchParams.get('city')];
  if (!searchParams.has('lat') && !searchParams.has('lon')) return named;
  const read = (name, limit) => { const text = searchParams.get(name) ?? '', value = Number(text); return /^-?\d{1,3}(\.\d{1,8})?$/.test(text) && Math.abs(value) <= limit ? Math.round(value * 100) / 100 : undefined; };
  const lat = read('lat', 90), lon = read('lon', 180);
  return lat === undefined || lon === undefined ? undefined : [lat, lon];
}
export function compactForecast(body, now, expiresAt) {
  const hours = (body?.properties?.timeseries ?? []).map(entry => {
    const details = entry.data?.instant?.details;
    const next = entry.data?.next_1_hours ?? entry.data?.next_6_hours;
    return { time: entry.time, temperature: details?.air_temperature, wind: details?.wind_speed, rain: (next?.details?.precipitation_amount ?? 0) > (entry.data?.next_1_hours ? 0.1 : 0.5) };
  }).filter(entry => Number.isFinite(entry.temperature) && Number.isFinite(entry.wind) && Number.isFinite(Date.parse(entry.time)));
  if (!hours.length) throw new Error('invalid forecast');
  return { hours, fetchedAt: new Date(now).toISOString(), expiresAt };
}
/** Counts the fetches of one client. Kept in memory only: addresses are never stored. */
export function clientLimit(perDay = PER_CLIENT) {
  let day = '', counts = new Map();
  return (client, now) => {
    const today = new Date(now).toISOString().slice(0, 10);
    if (day !== today || counts.size > 20000) { day = today; counts = new Map(); }
    const count = counts.get(client) ?? 0;
    if (count >= perDay) return false;
    counts.set(client, count + 1); return true;
  };
}
/** Looks at a few stored places at a time and drops the ones nobody asked about for two days. */
async function sweep(storage, from, now) {
  const page = await storage.list({ prefix: 'weather:', limit: 100, ...(from && { startAfter: from }) });
  const old = [...page].filter(([, value]) => !(Date.parse(value?.data?.fetchedAt) > now - FORGET)).map(([key]) => key);
  if (old.length) await storage.delete(old);
  return page.size < 100 ? '' : [...page.keys()].at(-1);
}
export async function weatherResponse(request, storage, fetcher = fetch, mayFetch = () => true) {
  const coords = placeAsked(request.url);
  if (!coords) return new Response('Unknown place', { status: 400 });
  const key = `weather:${coords}`, now = Date.now(), cached = await storage.get(key);
  if (cached && Date.parse(cached.data.expiresAt) > now) return Response.json(cached.data);
  // An older forecast for the same hours is far better than none. It keeps the time it was fetched at.
  const old = async status => {
    if (!cached || Date.parse(cached.data.fetchedAt) < now - SERVE_OLD) return new Response('Forecast unavailable', { status });
    const data = { ...cached.data, expiresAt: new Date(now + RETRY).toISOString() };
    await storage.put(key, { ...cached, data }); return Response.json(data);
  };
  if (!mayFetch(request.headers.get('X-Client') ?? '', now)) return old(429);
  const day = new Date(now).toISOString().slice(0, 10);
  const budget = await storage.transaction(async tx => {
    let saved = await tx.get('weather-budget');
    if (saved?.day !== day) saved = { day, count: 0, swept: saved?.swept };
    if (saved.count >= PER_DAY) return undefined;
    saved = { ...saved, count: saved.count + 1 }; await tx.put('weather-budget', saved); return saved;
  });
  if (!budget) return old(429);
  const headers = { 'User-Agent': 'Kombiqo/1.0 github.com/statelyx/kombiqo' };
  if (cached?.modified) headers['If-Modified-Since'] = cached.modified;
  try {
    const response = await fetcher(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${coords[0]}&lon=${coords[1]}`, { headers, signal: AbortSignal.timeout(8000) });
    if (!response.ok && response.status !== 304) return old(503);
    const expires = Date.parse(response.headers.get('Expires') ?? '');
    const expiresAt = new Date(Math.max(now + RETRY, Number.isFinite(expires) ? expires : now + 3600000)).toISOString();
    const data = response.status === 304 && cached ? { ...cached.data, expiresAt, fetchedAt: new Date(now).toISOString() } : compactForecast(await response.json(), now, expiresAt);
    await storage.put(key, { data, modified: response.headers.get('Last-Modified') ?? cached?.modified });
    if (budget.count % 20 === 1) {
      const swept = await sweep(storage, budget.swept, now);
      await storage.transaction(async tx => { await tx.put('weather-budget', { ...await tx.get('weather-budget'), swept }); });
    }
    return Response.json(data);
  } catch { return old(503); }
}
