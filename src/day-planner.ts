import { AppData, Garment, Occasion, Outfit, recommend, tastes } from './domain';
import { turkeyDate } from './turkey-date';

export type Weather = { temperature: number; rain: boolean; wind: number; source: 'manual' | 'forecast'; fetchedAt?: string; expiresAt?: string };
export type DayPlan = { id: string; title: string; date: string; time: string; endTime: string; city: string; venue: string; outdoors: boolean; occasion: Occasion; weather?: Weather; outfit?: Outfit };
export const CITIES = [
  { name: 'İstanbul', lat: 41.01, lon: 28.98 }, { name: 'Ankara', lat: 39.93, lon: 32.86 },
  { name: 'İzmir', lat: 38.42, lon: 27.14 }, { name: 'Antalya', lat: 36.9, lon: 30.7 },
  { name: 'Bursa', lat: 40.19, lon: 29.06 }, { name: 'Adana', lat: 37, lon: 35.32 },
  { name: 'Eskişehir', lat: 39.77, lon: 30.52 }, { name: 'Konya', lat: 37.87, lon: 32.48 },
  { name: 'Gaziantep', lat: 37.07, lon: 37.38 }, { name: 'Trabzon', lat: 41, lon: 39.72 },
  { name: 'Samsun', lat: 41.29, lon: 36.33 }, { name: 'Erzurum', lat: 39.9, lon: 41.27 },
];
export { turkeyDate };
export function planRange(plan: Pick<DayPlan, 'date' | 'time' | 'endTime'>) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(plan.time) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(plan.endTime)) throw new Error('Tarihi YYYY-AA-GG, saatleri SS:DD olarak gir.');
  const start = new Date(`${plan.date}T${plan.time}:00+03:00`);
  if (!Number.isFinite(+start) || turkeyDate(start) !== plan.date) throw new Error('Geçerli bir tarih gir.');
  let end = new Date(`${plan.date}T${plan.endTime}:00+03:00`);
  if (+end <= +start) end = new Date(+end + 86400000);
  return { start, end };
}
/** The forecast or typed weather of a plan, if it still counts. */
const current = (weather?: Weather) => weather?.source === 'forecast' && (!weather.expiresAt || Date.parse(weather.expiresAt) <= Date.now()) ? undefined : weather;
export const seasonNow = (date: string) => { const month = Number(date.slice(5, 7)); return month <= 2 || month === 12 ? 'Kış' : month <= 5 ? 'İlkbahar' : month <= 8 ? 'Yaz' : 'Sonbahar'; };
/** What the person filled in about season and warmth, on top of what the stylist reads from the piece itself. */
export function seasonBonus(date: string, temperature?: number) {
  const season = seasonNow(date);
  const desired = temperature === undefined ? undefined : temperature < 12 ? 'Sıcak' : temperature > 24 ? 'Hafif' : 'Orta';
  return (item: Garment) => (item.seasons?.length ? item.seasons.includes(season) ? 1 : -2 : 0) + (desired && item.warmth === desired ? 1 : 0);
}
export function dayOutfits(data: AppData, plan: DayPlan): Outfit[] {
  const weather = current(plan.weather);
  return recommend(data.items, tastes(data), plan.occasion, data.saved, data.rejected, data.feedback, data.profile?.brands, {
    profile: data.profile, date: new Date(`${plan.date}T12:00:00`), itemBonus: seasonBonus(plan.date, weather?.temperature),
    weather: weather && { temperature: weather.temperature, rain: plan.outdoors && weather.rain, wind: plan.outdoors ? weather.wind : 0 },
  }).slice(0, 3);
}
export type Forecast = { fetchedAt: string; expiresAt: string; hours: { time: string; temperature: number; wind: number; rain: boolean }[] };
export function weatherForPlan(forecast: Forecast, plan: DayPlan, now = Date.now()): Weather | undefined {
  if (!Number.isFinite(Date.parse(forecast.expiresAt)) || Date.parse(forecast.expiresAt) <= now) return;
  const { start, end } = planRange(plan);
  const hours = forecast.hours.filter(hour => Date.parse(hour.time) >= +start - 3600000 && Date.parse(hour.time) <= +end);
  if (!hours.length || Date.parse(hours[0].time) > +start || Date.parse(hours[hours.length - 1].time) < +end - 3600000) return;
  if (hours.some((hour, i) => i > 0 && Date.parse(hour.time) - Date.parse(hours[i - 1].time) > 3600000)) return;
  return { temperature: Math.round(Math.min(...hours.map(hour => hour.temperature))), wind: Math.max(...hours.map(hour => hour.wind)), rain: hours.some(hour => hour.rain), source: 'forecast', fetchedAt: forecast.fetchedAt, expiresAt: forecast.expiresAt };
}

const byTime = (a: DayPlan, b: DayPlan) => (a.date + a.time).localeCompare(b.date + b.time);
/** Plans that are not over yet, soonest first. */
export const upcoming = (data: AppData, now = new Date()): DayPlan[] => (data.plans ?? []).filter(plan => +planRange(plan).end > +now).sort(byTime);
export const plansOn = (data: AppData, date: string): DayPlan[] => (data.plans ?? []).filter(plan => plan.date === date).sort(byTime);

const inWash = (data: AppData, outfit?: Outfit) => !!outfit && data.items.some(item => item.laundry && outfit.itemIds.includes(item.id));
/** Today's planned outfit that cannot be worn because a piece of it waits in the laundry basket. */
export const heldUp = (data: AppData, now = new Date()): Outfit | undefined => data.worn?.date === turkeyDate(now) ? undefined : upcoming(data, now).find(plan => plan.date === turkeyDate(now) && inWash(data, plan.outfit))?.outfit;

/**
 * The outfit the person already settled for a day: what they wore, or the plan that comes first and is not over.
 * Today an outfit with a piece in the laundry basket does not count; on a later day it may be clean again.
 */
export function settledOutfit(data: AppData, date: string, now = new Date()): Outfit | undefined {
  if (data.worn?.date === date) return data.worn.outfit;
  const today = date === turkeyDate(now);
  return upcoming(data, now).find(plan => plan.date === date && plan.outfit && !(today && inWash(data, plan.outfit)))?.outfit;
}
/** Puts an outfit on a day. Without a plan to join it becomes the outfit for the whole day and replaces the earlier one. */
export function placeOutfit(data: AppData, outfit: Outfit, date: string, planId = `gun-${date}`): AppData {
  const plans = data.plans ?? [], known = plans.find(plan => plan.id === planId);
  const plan: DayPlan = known ? { ...known, outfit } : { id: planId, title: 'Günün kombini', date, time: '08:00', endTime: '23:00', city: data.weatherCity ?? '', venue: '', outdoors: true, occasion: outfit.occasion, outfit };
  return { ...data, plans: [...plans.filter(entry => entry.id !== planId), plan].slice(-100) };
}
