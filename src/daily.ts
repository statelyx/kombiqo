import { AppData, Garment, Occasion, Outfit, recommend, tastes } from './domain';
import { DayPlan, dayOutfits, Forecast, settledOutfit, turkeyDate, Weather, weatherForPlan } from './day-planner';
import { Look, lookFor } from './look';

export type DayWeather = { label: string; temperature: string; rain: boolean; low: number; wind: number };
export type DailyOutfit = { date: Date; outfit: Outfit; items: Garment[]; weather?: DayWeather };
type Day = { date: Date; turn: number; outfit?: Outfit; weather?: DayWeather };
export const dailyOccasion = (data: AppData): Occasion => data.profile?.occasions?.[0] ?? 'Günlük';

const DAY = 86400000;
const two = (value: number) => String(value).padStart(2, '0');

// What the day outside looks like: from now (or 08:00) until the evening, Turkey time.
function planFor(data: AppData, date: Date, now: Date): DayPlan {
  const today = turkeyDate(date) === turkeyDate(now);
  const start = today ? Math.min(21, Math.max(8, new Date(now.getTime() + 10800000).getUTCHours())) : 8;
  return { id: 'daily', title: '', date: turkeyDate(date), time: `${two(start)}:00`, endTime: `${two(Math.max(20, start + 2))}:00`, city: data.weatherCity ?? '', venue: '', outdoors: true, occasion: dailyOccasion(data) };
}
function describe(forecast: Forecast, plan: DayPlan, { rain, wind }: Weather): DayWeather {
  const from = Date.parse(`${plan.date}T${plan.time}:00+03:00`) - 3600000, to = Date.parse(`${plan.date}T${plan.endTime}:00+03:00`);
  const degrees = forecast.hours.filter(hour => Date.parse(hour.time) >= from && Date.parse(hour.time) <= to).map(hour => hour.temperature);
  const low = Math.round(Math.min(...degrees)), high = Math.round(Math.max(...degrees));
  const temperature = low === high ? `${low}°` : `${low}° / ${high}°`;
  return { temperature, rain, low, wind, label: `${plan.city} ${temperature}${rain ? ', yağışlı' : ''}` };
}

// One outfit per day. What the person planned or wore comes first. Days covered by the forecast are matched to the weather; the others
// take turns through the best matches, so the suggestion changes daily but not within a day.
function planDays(data: AppData, now: Date, forecast: Forecast | undefined, days: number): Day[] {
  const hidden = new Set([...data.rejected, ...data.saved.map(entry => entry.id)]);
  const ideas = recommend(data.items, tastes(data), dailyOccasion(data), data.saved, [...hidden], data.feedback, data.profile?.brands, { profile: data.profile });
  return Array.from({ length: days }, (_, day): Day => {
    // The first entry starts now; the others start at local midnight.
    const date = day ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + day) : now;
    const turn = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
    const plan = planFor(data, date, now);
    const weather = forecast && data.weatherCity ? weatherForPlan(forecast, plan, now.getTime()) : undefined;
    const matched = weather ? dayOutfits(data, { ...plan, weather }).filter(outfit => !hidden.has(outfit.id)) : [];
    const outfit = settledOutfit(data, plan.date, now) ?? (matched.length ? matched[turn % matched.length] : ideas[turn % 7 % (ideas.length || 1)]);
    return { date, turn, outfit, weather: weather && forecast && describe(forecast, plan, weather) };
  });
}
const itemsOf = (data: AppData, outfit?: Outfit) => outfit?.itemIds.flatMap(id => data.items.find(item => item.id === id) ?? []) ?? [];

export function dailyOutfits(data: AppData, now: Date, forecast?: Forecast, days = 7): DailyOutfit[] {
  return planDays(data, now, forecast, days).flatMap(({ date, outfit, weather }) => outfit ? [{ date, outfit, items: itemsOf(data, outfit), weather }] : []);
}

// What the widget shows: the tones of the day's outfit and what the weather asks for.
export type DailyLook = { date: Date; look: Look; weather?: DayWeather };
export function dailyLooks(data: AppData, now: Date, forecast?: Forecast, days = 7): DailyLook[] {
  return planDays(data, now, forecast, days).map(({ date, turn, outfit, weather }) => ({ date, weather, look: lookFor(itemsOf(data, outfit), dailyOccasion(data), turn, weather) }));
}
