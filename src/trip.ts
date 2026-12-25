import { AppData, Occasion, Outfit, recommend, tastes } from './domain';
import { DayPlan, Forecast, seasonBonus, weatherForPlan } from './day-planner';
import { climateOf, Place, PLACES } from './places';
import { traits } from './stylist';

export type Trip = { place: string; start: string; end: string; occasions?: Occasion[]; /** Also use pieces the person is thinking of buying. */ wanted?: boolean };
/** 'climate' is the long-term average of that time of year, not a forecast, and must be shown as such. */
export type TripWeather = { low: number; high: number; rain: boolean; source: 'forecast' | 'climate' };
export type TripDay = { date: string; occasion: Occasion; outfit: Outfit; weather?: TripWeather };
export type TripPlan = { days: TripDay[]; /** Everything to pack, each piece once. */ pack: string[]; missing?: string };

export const LONGEST_TRIP = 14;
const dayAfter = (date: string, days: number) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
const placeOf = (name: string): Place | undefined => PLACES.find(place => place.name === name);

function weatherOn(trip: Trip, date: string, forecast?: Forecast, now = Date.now()): TripWeather | undefined {
  if (forecast) {
    const plan = { date, time: '08:00', endTime: '21:00' } as DayPlan, found = weatherForPlan(forecast, plan, now);
    if (found) {
      const from = Date.parse(`${date}T08:00:00+03:00`), degrees = forecast.hours.filter(hour => Date.parse(hour.time) >= from && Date.parse(hour.time) <= from + 13 * 3600000).map(hour => hour.temperature);
      return { low: Math.round(Math.min(...degrees)), high: Math.round(Math.max(...degrees)), rain: found.rain, source: 'forecast' };
    }
  }
  const place = placeOf(trip.place);
  if (!place) return;
  const { low, high, wetDays } = climateOf(place, date);
  // A place where it rains more than every third day needs shoes that can take it.
  return { low, high, rain: (wetDays ?? 0) >= 11, source: 'climate' };
}

/**
 * One outfit a day for a trip. A suitcase is small, so shoes and coats are used again while the tops change.
 * The forecast is optional and must belong to the place; days it does not cover use the usual weather of that time of year.
 */
export function tripOutfits(data: AppData, trip: Trip, forecast?: Forecast, now = Date.now()): TripPlan {
  const length = Math.round((Date.parse(trip.end) - Date.parse(trip.start)) / 86400000) + 1;
  if (!Number.isFinite(length) || length < 1) return { days: [], pack: [], missing: 'Dönüş tarihi gidişten önce olamaz.' };
  const occasions: Occasion[] = trip.occasions?.length ? trip.occasions : ['Günlük'];
  const byId = new Map(data.items.map(item => [item.id, item])), packed = new Set<string>(), used = new Map<string, number>(), days: TripDay[] = [], cached = new Map<string, Outfit[]>();
  for (let index = 0; index < Math.min(length, LONGEST_TRIP); index++) {
    const date = dayAfter(trip.start, index), occasion = occasions[index % occasions.length], weather = weatherOn(trip, date, forecast, now);
    // Outside from morning to evening: closer to the low than to the high.
    const temperature = weather && Math.round(weather.low + (weather.high - weather.low) * .4), key = `${occasion}|${temperature}|${weather?.rain}|${date.slice(0, 7)}`;
    if (!cached.has(key)) {
      const season = seasonBonus(date, temperature);
      cached.set(key, recommend(data.items, tastes(data), occasion, data.saved, data.rejected, data.feedback, data.profile?.brands, {
        profile: data.profile, wanted: trip.wanted, date: new Date(`${date}T12:00:00`), itemBonus: item => season(item) + (item.wanted ? 4 : 0), weather: temperature === undefined ? undefined : { temperature, rain: weather?.rain },
      }));
    }
    const cost = (outfit: Outfit, rank: number) => rank * .7 + (outfit.direction ? 0 : 15) + outfit.itemIds.reduce((sum, id) => {
      const category = byId.get(id)?.category, times = used.get(id) ?? 0;
      return sum + (category === 'Üstler' || category === 'Elbiseler' ? times * 7 + (days[days.length - 1]?.outfit.itemIds.includes(id) ? 8 : 0) : packed.has(id) ? 0 : category === 'Dış giyim' ? 5 : category === 'Ayakkabılar' ? 3 : 1.5);
    }, 0) + (days.some(day => day.outfit.id === outfit.id) ? 12 : 0);
    const best = cached.get(key)!.map((outfit, rank) => ({ outfit, cost: cost(outfit, rank) })).sort((a, b) => a.cost - b.cost)[0]?.outfit;
    if (!best) continue;
    best.itemIds.forEach(id => { packed.add(id); used.set(id, (used.get(id) ?? 0) + 1); });
    days.push({ date, occasion, outfit: best, weather });
  }
  const missing = lacking(data, days, packed, length);
  return { days, pack: [...packed], ...(missing ? { missing } : {}) };
}
/** What this trip asks for and the wardrobe does not have. */
function lacking(data: AppData, days: TripDay[], packed: Set<string>, length: number): string | undefined {
  if (!days.length) return 'Bu tarihler ve etkinlik için dolabında tam bir kombin çıkmadı. En az bir üst, bir alt ve bir ayakkabı gerekiyor.';
  const pieces = data.items.filter(item => packed.has(item.id)), cold = days.some(day => day.weather && day.weather.low < 8), wet = days.some(day => day.weather?.rain), hot = days.some(day => day.weather && day.weather.high >= 28);
  if (cold && !pieces.some(item => ['kaban', 'sisme'].includes(traits(item).kind))) return 'Soğuk günler var ama valizde kaban veya kalın mont yok.';
  if (wet && !pieces.some(item => item.category === 'Ayakkabılar' && (item.rainReady || ['bot', 'postal', 'cizme'].includes(traits(item).kind) && item.rainReady !== false))) return `${days.some(day => day.weather?.rain && day.weather.source === 'forecast') ? 'Yağmur bekleniyor' : 'Bu mevsimde yağmur sık görülür'} ama valizde ıslanmaya uygun ayakkabı yok.`;
  if (hot && !pieces.some(item => ['Üstler', 'Elbiseler'].includes(item.category) && ['tisort', 'atlet', 'polo', 'gomlek', 'bluz', 'body', 'elbise', 'tulum'].includes(traits(item).kind))) return 'Sıcak günler var ama valizde ince bir üst yok.';
  if (length > LONGEST_TRIP) return `İlk ${LONGEST_TRIP} gün hazırlandı; sonrası için aynı valizi yıkayıp yeniden kullanabilirsin.`;
  return undefined;
}
export { PLACES };
