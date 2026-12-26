import { AppData, Garment, Outfit, recommend, tastes } from './domain';
import { addDays } from './day-date';
import { seasonNow, seasonBonus } from './day-planner';
import { Conditions, suitsWeather, usual } from './stylist';
import { turkeyDate } from './turkey-date';
import { available, wearLog } from './wardrobe-tools';

export const FORGOTTEN_AFTER = 21, REST_DAYS = 30;
/** `days` since it was last worn or, when it never was, since it was added. */
export type Waiting = { item: Garment; days: number; never: boolean };

/** The day a piece was added: written down, or read from its id, which starts with that moment. */
export function addedOn(item: Garment): string | undefined {
  const stamp = Number(/^item-(\d{13})-/.exec(item.id)?.[1]);
  return item.addedAt ?? (stamp ? turkeyDate(new Date(stamp)) : undefined);
}
const noon = (date: string) => new Date(`${date}T12:00:00`);
/** The person's own pieces that could be worn now, longest wait first. A summer dress in December is not forgotten, it is resting. */
export function waitingPieces(data: AppData, today = turkeyDate(), weather: Conditions = usual(noon(today))): Waiting[] {
  const season = seasonNow(today);
  return data.items.flatMap((item): Waiting[] => {
    const since = item.lastWorn ?? addedOn(item);
    if (!since || item.demo || item.wanted || !available(item, data.profile) || (item.restUntil && item.restUntil > today) || !suitsWeather(item, weather) || (item.seasons?.length && !item.seasons.includes(season))) return [];
    const days = Math.round((Date.parse(today) - Date.parse(since)) / 86400000);
    return days > 0 ? [{ item, days, never: !item.lastWorn }] : [];
  }).sort((a, b) => b.days - a.days);
}
export const forgottenPieces = (waiting: Waiting[]) => waiting.filter(entry => entry.days >= FORGOTTEN_AFTER);
/** Leaves a piece alone for a month. */
export const letRest = (data: AppData, id: string, today = turkeyDate()): AppData => ({ ...data, items: data.items.map(item => item.id === id ? { ...item, restUntil: addDays(today, REST_DAYS) } : item) });

const key = (outfit: Outfit) => outfit.itemIds.slice().sort().join();
/** Outfits around one piece that the person has not kept, planned or worn, as different from each other as the wardrobe allows. */
export function freshOutfits(data: AppData, item: Garment, { today = turkeyDate(), weather, shown = [], count = 3 }: { today?: string; weather?: Conditions; shown?: string[]; count?: number } = {}): Outfit[] {
  const known = new Set([...data.saved, ...(data.plans ?? []).flatMap(plan => plan.outfit ?? []), ...wearLog(data).map(day => day.outfit)].map(key)), bonus = seasonBonus(today, weather?.temperature), first = data.profile?.occasions ?? ['Günlük'];
  const occasions = [...item.occasions].sort((a, b) => Number(first.includes(b)) - Number(first.includes(a)));
  const pool = occasions.flatMap(occasion => recommend(data.items, tastes(data), occasion, data.saved, data.rejected, data.feedback, data.profile?.brands, { pinned: item.id, profile: data.profile, weather, date: noon(today), itemBonus: bonus }).map((outfit, rank) => ({ outfit, rank })))
    .filter(({ outfit }, index, all) => outfit.itemIds.includes(item.id) && !known.has(key(outfit)) && !shown.includes(outfit.id) && all.findIndex(other => key(other.outfit) === key(outfit)) === index);
  const picked: Outfit[] = [];
  while (pool.length && picked.length < count) {
    const cost = ({ outfit, rank }: typeof pool[number]) => rank * .4 + picked.reduce((sum, other) => sum + outfit.itemIds.filter(id => id !== item.id && other.itemIds.includes(id)).length * 2 + (other.direction === outfit.direction ? 4 : 0), 0);
    const best = pool.reduce((low, entry, index) => cost(entry) < cost(pool[low]) ? index : low, 0);
    picked.push(pool.splice(best, 1)[0].outfit);
  }
  return picked;
}
