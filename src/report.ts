import { addDays } from './day-date';
import { AppData, COLORS, Garment, Outfit } from './domain';
import { plansOn, turkeyDate } from './day-planner';
import { dosesOn, stamp } from './health';
import { wearLog } from './wardrobe-tools';
import { WATER_GLASSES, dayLog, guided, targets, total, weekday } from './wellness';

/** Ticked doses are kept for 30 days, so a week further back would look worse than it was. */
export const WEEKS_BACK = 3;
export const mondayOf = (date: string) => addDays(date, -weekday(date));
/** On a Monday the week that has just ended is the one to look back on. */
export const reportWeek = (date = turkeyDate()) => mondayOf(weekday(date) === 0 ? addDays(date, -1) : date);

export type ReportDay = { date: string; outfit?: Outfit; items: Garment[]; /** Not over the horizon yet. */ ahead: boolean; /** Nothing noted, but an outfit was planned for this day. */ planned?: Outfit };
export type Report = {
  start: string; end: string; over: boolean; days: ReportDay[]; dressed: number; pieces: number;
  favourite?: { item: Garment; times: number }; firsts: Garment[]; colors: { name: string; hex: string; share: number }[];
  food?: { days: number; /** Average of the finished days with an entry. */ kcal?: number; spread: number; goal?: number };
  water?: { days: number; average: number; full: number }; moves: number;
  doses?: { taken: number; due: number };
};
/** One week, Monday to Sunday, from what the person noted. Nothing is filled in for days without a record. */
export function weeklyReport(data: AppData, start: string, now = new Date()): Report {
  const today = turkeyDate(now), moment = stamp(now), dates = Array.from({ length: 7 }, (_, i) => addDays(start, i)), past = dates.filter(date => date <= today), log = wearLog(data);
  const days = dates.map((date): ReportDay => {
    const outfit = log.find(day => day.date === date)?.outfit;
    return { date, outfit, items: outfit?.itemIds.flatMap(id => data.items.find(item => item.id === id) ?? []) ?? [], ahead: date > today, planned: outfit || date >= today ? undefined : plansOn(data, date).find(plan => plan.outfit)?.outfit };
  });
  const times = new Map<Garment, number>();
  for (const day of days) for (const item of day.items) times.set(item, (times.get(item) ?? 0) + 1);
  const [most] = [...times].sort((a, b) => b[1] - a[1]), tones = new Map<string, number>(), worn = [...times.values()].reduce((sum, count) => sum + count, 0);
  for (const [item, count] of times) tones.set(item.colorName, (tones.get(item.colorName) ?? 0) + count);
  const w = data.wellness, logs = w ? past.map(date => ({ date, ...dayLog(w, date) })) : [], fed = logs.filter(day => day.entries.length), whole = fed.filter(day => day.date < today), drunk = logs.filter(day => day.water > 0);
  const doses = data.health ? past.flatMap(date => dosesOn(data.health!, date)).filter(dose => dose.taken || `${dose.date}T${dose.time}` <= moment) : [];
  return {
    start, end: dates[6], over: dates[6] < today, days, dressed: days.filter(day => day.outfit).length, pieces: times.size,
    favourite: most && most[1] > 1 ? { item: most[0], times: most[1] } : undefined,
    // Worn for the first time ever: every wear it has falls in this week.
    firsts: [...times].filter(([item, count]) => !item.demo && item.wearCount === count).map(([item]) => item),
    colors: [...tones].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, share: count / worn, hex: COLORS.find(color => color.name === name)?.hex ?? [...times.keys()].find(item => item.colorName === name)!.color })),
    ...(fed.length ? { food: { days: fed.length, spread: whole.length ? whole.reduce((sum, day) => sum + day.entries.reduce((all, entry) => all + (entry.spread ?? 0), 0), 0) / whole.length : 0, ...(whole.length ? { kcal: whole.reduce((sum, day) => sum + total(day.entries).kcal, 0) / whole.length } : {}), ...(w && guided(w) ? { goal: targets(w).kcal } : {}) } } : {}),
    ...(drunk.length ? { water: { days: drunk.length, average: drunk.reduce((sum, day) => sum + day.water, 0) / drunk.length, full: drunk.filter(day => day.water >= WATER_GLASSES).length } } : {}),
    moves: logs.filter(day => day.habits.includes('hareket')).length,
    ...(doses.length ? { doses: { taken: doses.filter(dose => dose.taken).length, due: doses.length } } : {}),
  };
}
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
/** "21–27 Aralık", or "28 Aralık – 3 Ocak". */
export function weekText(start: string, end: string): string {
  const [from, to] = [start, end].map(date => ({ day: Number(date.slice(8)), month: MONTHS[Number(date.slice(5, 7)) - 1] }));
  return from.month === to.month ? `${from.day}–${to.day} ${to.month}` : `${from.day} ${from.month} – ${to.day} ${to.month}`;
}
/** First wears say something once other pieces have been worn before; in the first weeks everything is new. */
export const newToo = ({ firsts, pieces }: Report) => firsts.length > 0 && firsts.length * 2 <= pieces;
/** One warm sentence that says only what the records show. */
export function headline(report: Report): string {
  const { dressed, pieces, over, firsts, favourite } = report;
  if (!dressed) return over ? 'Bu hafta not düşmemişsin. Olur öyle.' : 'Haftan burada birikecek.';
  if (dressed === 7) return 'Haftanın her günü tamam.';
  if (firsts.length > 1 && newToo(report)) return `${firsts.length} parça ilk kez sokağa çıktı.`;
  if (favourite && favourite.times > 2) return `Bu haftanın gözdesi: ${favourite.item.name}.`;
  return `${dressed} günde ${pieces} farklı parça giydin.`;
}
