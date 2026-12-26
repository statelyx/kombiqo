import { AppData, Garment, Occasion, Outfit, recommend, tastes } from './domain';
import { DayPlan, Forecast, hoursOver, planRange, seasonBonus, settledOutfit, turkeyDate, Weather, weatherForPlan } from './day-planner';
import { isNight } from './hours';
import { Look, lookFor } from './look';

export type DayWeather = { label: string; temperature: string; rain: boolean; low: number; wind: number; /** What is left of the day is dark. */ night?: boolean };
export type DailyOutfit = { date: Date; outfit: Outfit; items: Garment[]; weather?: DayWeather; /** The weather the outfit was chosen for, when a newer forecast came since. */ chosenFor?: DayWeather };
type Day = Omit<DailyOutfit, 'outfit' | 'items'> & { turn: number; outfit?: Outfit };
export const dailyOccasion = (data: AppData): Occasion => data.profile?.occasions?.[0] ?? 'Günlük';

const DAY = 86400000;
const two = (value: number) => String(value).padStart(2, '0');

// What the day outside looks like: from now (or 08:00) until the evening, Turkey time. Late at night it is the next two hours, past midnight if needed.
function planFor(data: AppData, date: Date, now: Date): DayPlan {
  const today = turkeyDate(date) === turkeyDate(now);
  const start = today ? Math.max(8, new Date(now.getTime() + 10800000).getUTCHours()) : 8;
  return { id: 'daily', title: '', date: turkeyDate(date), time: `${two(start)}:00`, endTime: `${two(Math.max(20, start + 2) % 24)}:00`, city: data.weatherCity ?? '', venue: '', outdoors: true, occasion: dailyOccasion(data) };
}
function describe(forecast: Forecast, plan: DayPlan, { rain, wind }: Weather): DayWeather {
  const { start, end } = planRange(plan), degrees = hoursOver(forecast, plan).map(hour => hour.temperature), night = isNight(+start, forecast) && isNight(+end - 3600000, forecast);
  const low = Math.round(Math.min(...degrees)), high = Math.round(Math.max(...degrees));
  const temperature = low === high ? `${low}°` : `${low}° / ${high}°`;
  return { temperature, rain, low, wind, night, label: `${plan.city} ${temperature}${rain ? ', yağışlı' : ''}` };
}

export type WeekOptions = { /** Also dress the days with pieces the person is thinking of buying. */ wanted?: boolean };
// One outfit per day. What the person planned or wore comes first. The others take turns through the best matches for that day's weather
// (without a forecast: the usual weather of the month), so the suggestion changes daily but not within a day. No outfit comes back in
// the same week and no top is worn two days in a row, as long as the wardrobe allows it.
function planDays(data: AppData, now: Date, forecast: Forecast | undefined, days: number, { wanted }: WeekOptions = {}): Day[] {
  const hidden = [...data.rejected, ...data.saved.map(entry => entry.id)], occasion = dailyOccasion(data), lists = new Map<string, Outfit[]>();
  const ideasFor = (date: string, real?: Weather) => {
    // Days within a degree or two share one list, which keeps a whole week quick on the phone.
    const weather = real && { ...real, temperature: Math.round(real.temperature / 3) * 3 };
    const key = weather ? `${weather.temperature}|${weather.rain}|${weather.wind >= 8}|${date.slice(0, 7)}` : date.slice(0, 7);
    if (!lists.has(key)) {
      const season = seasonBonus(date, weather?.temperature);
      const ideas = recommend(data.items, tastes(data), occasion, data.saved, hidden, data.feedback, data.profile?.brands, { profile: data.profile, wanted, weather, date: new Date(`${date}T12:00:00`), itemBonus: item => season(item) + (item.wanted ? 5 : 0) });
      const styled = ideas.filter(outfit => outfit.direction);
      lists.set(key, styled.length >= 3 ? styled : ideas);
    }
    return lists.get(key)!;
  };
  const upper = (outfit?: Outfit) => outfit?.itemIds.find(id => ['Üstler', 'Elbiseler'].includes(data.items.find(item => item.id === id)?.category ?? ''));
  const yesterday = turkeyDate(new Date(now.getTime() - DAY));
  const used = new Set<string>();
  let before = data.worn?.date === yesterday ? data.worn.outfit : undefined;
  return Array.from({ length: days }, (_, day): Day => {
    // The first entry starts now; the others start at local midnight.
    const date = day ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + day) : now;
    const turn = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
    const plan = planFor(data, date, now);
    const seen = (from?: Forecast, at = plan) => { const found = from && data.weatherCity ? weatherForPlan(from, at) : undefined; return found && { found, day: describe(from!, at, found) }; };
    const shown = seen(forecast), chosen = forecast?.chosenWith, basis = chosen ? seen(chosen.forecast, planFor(data, date, new Date(chosen.at))) ?? shown : shown;
    let outfit = settledOutfit(data, plan.date, now);
    if (!outfit) {
      const ideas = ideasFor(plan.date, basis?.found), start = ideas.length ? turn % Math.min(7, ideas.length) : 0;
      const order = [...ideas.slice(start), ...ideas.slice(0, start)], top = upper(before);
      outfit = order.find(idea => !used.has(idea.id) && upper(idea) !== top && idea.direction !== before?.direction) ?? order.find(idea => !used.has(idea.id) && upper(idea) !== top)
        ?? order.find(idea => !used.has(idea.id)) ?? order.find(idea => idea.id !== before?.id) ?? order[0];
    }
    if (outfit) used.add(outfit.id);
    before = outfit;
    return { date, turn, outfit, weather: shown?.day, chosenFor: basis?.day };
  });
}
const itemsOf = (data: AppData, outfit?: Outfit) => outfit?.itemIds.flatMap(id => data.items.find(item => item.id === id) ?? []) ?? [];

export function dailyOutfits(data: AppData, now: Date, forecast?: Forecast, days = 7, options?: WeekOptions): DailyOutfit[] {
  return planDays(data, now, forecast, days, options).flatMap(({ date, outfit, weather, chosenFor }) => outfit ? [{ date, outfit, items: itemsOf(data, outfit), weather, chosenFor }] : []);
}

// What the widget shows: the tones of the day's outfit and what the weather asks for.
export type DailyLook = { date: Date; look: Look; weather?: DayWeather };
export function dailyLooks(data: AppData, now: Date, forecast?: Forecast, days = 7): DailyLook[] {
  return planDays(data, now, forecast, days).map(({ date, turn, outfit, weather }) => ({ date, weather, look: lookFor(itemsOf(data, outfit), dailyOccasion(data), turn, weather) }));
}
