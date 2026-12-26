import { addDays, prettyDate } from './day-date';
import { weekday } from './wellness';

// Medicines and vitamins. The person enters what, how often and when, as their doctor or the leaflet says;
// the app only spreads it over days and reminds. It never suggests a dose, a frequency or a medicine.
export const KINDS = ['İlaç', 'Vitamin', 'Takviye'] as const;
export const FOODS = ['Fark etmez', 'Aç karnına', 'Tok karnına'] as const;
export type Medicine = {
  id: string; name: string; kind: typeof KINDS[number];
  /** As written by the person: "1 tablet". */
  amount?: string; food?: typeof FOODS[number];
  /** 0 is Monday. */
  days: number[]; times: string[];
  /** Only on these dates instead of every week; `days` then holds their weekdays. */ dates?: string[];
  /** Turkey time, "2026-12-26T09:00". Doses before `start`, and from `end` on, are not part of the plan. */
  start: string; end?: string;
  remind: boolean;
};
export type Health = { items: Medicine[]; /** Dose keys ticked on a date. */ taken: Record<string, string[]> };
export type Dose = { key: string; item: Medicine; date: string; time: string; taken: boolean };

export const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const MAX_ITEMS = 30, MAX_TIMES = 6, MAX_COURSE = 365, MAX_DATES = 24;
const KEPT_DAYS = 30;
export const emptyHealth = (): Health => ({ items: [], taken: {} });
/** The moment in Turkey as "2026-12-26T09:00", which sorts and compares as text. */
export const stamp = (now = new Date()) => new Date(now.getTime() + 10800000).toISOString().slice(0, 16);


/** `count` days of the week, as evenly apart as possible, the first one on `first`. */
export function spreadDays(count: number, first: number): number[] {
  return Array.from({ length: count }, (_, index) => (first + Math.floor(index * 7 / count)) % 7).sort((a, b) => a - b);
}
// Only a starting point for the clock; the form asks the person to set the hours they were given.
const TIMES = [['09:00'], ['09:00', '21:00'], ['08:00', '14:00', '20:00'], ['08:00', '12:00', '16:00', '20:00'], ['08:00', '11:00', '14:00', '17:00', '20:00'], ['07:00', '10:00', '13:00', '16:00', '19:00', '22:00']];
export const startTimes = (count: number) => [...TIMES[count - 1]];

const planned = (item: Medicine, date: string, time: string) => { const at = `${date}T${time}`; return (item.dates ? item.dates.includes(date) : item.days.includes(weekday(date))) && at >= item.start && (!item.end || at < item.end); };
export function dosesOn(health: Health, date: string): Dose[] {
  const ticked = health.taken[date] ?? [];
  return health.items.flatMap(item => item.times.map(time => ({ key: `${item.id}@${time}`, item, date, time })))
    .map(dose => ({ ...dose, taken: ticked.includes(dose.key) }))
    // A dose already taken today stays on the list when the plan changes later that day.
    .filter(dose => dose.taken || planned(dose.item, date, dose.time))
    .sort((a, b) => a.time.localeCompare(b.time) || a.item.name.localeCompare(b.item.name, 'tr'));
}
export function toggleDose(health: Health, date: string, key: string): Health {
  const list = health.taken[date] ?? [], next = list.includes(key) ? list.filter(entry => entry !== key) : [...list, key];
  const oldest = addDays(date, -KEPT_DAYS);
  return { ...health, taken: Object.fromEntries(Object.entries({ ...health.taken, [date]: next }).filter(([day, keys]) => day >= oldest && keys.length)) };
}
/** The dose to show first today: the earliest one that is not ticked. */
export const nextDose = (health: Health, date: string) => dosesOn(health, date).find(dose => !dose.taken);

/** The first dose at or after a moment, or nothing when the plan is over by then. */
export function firstDose(item: Pick<Medicine, 'days' | 'times' | 'dates'>, from: string): string | undefined {
  const times = [...item.times].sort();
  if (item.dates) return item.dates.flatMap(date => times.map(time => `${date}T${time}`)).sort().find(at => at >= from);
  for (let i = 0; i < 8; i++) {
    const date = addDays(from.slice(0, 10), i);
    if (!item.days.includes(weekday(date))) continue;
    const time = times.find(entry => `${date}T${entry}` >= from);
    if (time) return `${date}T${time}`;
  }
  return undefined;
}
/** A course of whole days counted from its first dose, so one that starts in the evening still gets every dose. */
export const courseEnd = (first: string, days: number) => `${addDays(first.slice(0, 10), days)}${first.slice(10)}`;
export function lastDose(item: Medicine): string | undefined {
  if (!item.end) return undefined;
  const times = [...item.times].sort().reverse();
  for (let i = 0; i < 8; i++) {
    const date = addDays(item.end.slice(0, 10), -i), time = times.find(entry => planned(item, date, entry));
    if (time) return `${date}T${time}`;
  }
  return undefined;
}
export const isOver = (item: Medicine, now: string) => !!item.end && item.end <= now;
export const daysLeft = (item: Medicine, now: string) => item.end ? Math.max(1, Math.ceil((Date.parse(`${item.end}Z`) - Date.parse(`${now}Z`)) / 86400000)) : undefined;

const shortDate = (date: string) => prettyDate(date).replace(/ \d{4}$/, '');
const list = (words: string[]) => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ve ${words[words.length - 1]}`;
/** "Pazartesi ve Perşembe, saat 09:00" or "28 Aralık ve 15 Ocak, saat 09:00" */
export const scheduleText = ({ days, times, dates }: Pick<Medicine, 'days' | 'times' | 'dates'>) => `${dates ? list(dates.length > 4 ? [...dates.slice(0, 3).map(shortDate), `${dates.length - 3} tarih daha`] : dates.map(shortDate)) : days.length === 7 ? 'Her gün' : list(days.map(day => DAY_NAMES[day]))}, saat ${list(times)}`;
export const detailText = ({ amount, food }: Medicine) => [amount, food && food !== 'Fark etmez' ? food.toLocaleLowerCase('tr') : ''].filter(Boolean).join(', ');

export type Draft = Omit<Medicine, 'start' | 'end'> & { /** Length of a course in days; without it the plan goes on. */ course?: number };
export function validateDraft(draft: Draft, others: Medicine[], now = stamp()): string {
  const name = draft.name.trim();
  if (!name) return 'İlacın veya vitaminin adını yaz.';
  if (others.some(item => item.id !== draft.id && item.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) return `${name} zaten listende. Saatini veya gününü değiştirmek için listeden aç.`;
  if (draft.dates) { if (!draft.dates.length) return 'En az bir tarih seç.'; if (!firstDose(draft, now)) return 'Seçtiğin tarih ve saat geçti. İleri bir zaman seç.'; }
  else if (!draft.days.length) return 'En az bir gün seç.';
  if (new Set(draft.times).size !== draft.times.length) return 'Aynı saati iki kez yazdın. Birini değiştir.';
  if (draft.course !== undefined && !(Number.isInteger(draft.course) && draft.course >= 1 && draft.course <= MAX_COURSE)) return `Kaç gün süreceğini 1 ile ${MAX_COURSE} arasında yaz.`;
  return '';
}
/** Puts a filled form into the plan. A changed schedule counts from now, so it never makes earlier hours look missed. */
export function saveMedicine(health: Health, { course, ...draft }: Draft, now: string): Health {
  const old = health.items.find(item => item.id === draft.id);
  const values = { ...draft, name: draft.name.trim(), amount: draft.amount?.trim() || undefined, dates: draft.dates && [...draft.dates].sort(), days: (draft.dates ? [...new Set(draft.dates.map(weekday))] : [...draft.days]).sort((a, b) => a - b), times: [...draft.times].sort() };
  // Dated doses are over at the end of their last day.
  const last = values.dates?.[values.dates.length - 1];
  const same = !!old && old.dates?.join() === values.dates?.join() && old.days.join() === values.days.join() && old.times.join() === values.times.join() && (!!last || (old.end ? daysLeft(old, now) : undefined) === course) && !isOver(old, now);
  const next: Medicine = same ? { ...values, start: old.start, end: old.end } : { ...values, start: now, end: last ? `${addDays(last, 1)}T00:00` : course ? courseEnd(firstDose(values, now) ?? now, course) : undefined };
  return { ...health, items: old ? health.items.map(item => item.id === next.id ? next : item) : [...health.items, next] };
}
export const removeMedicine = (health: Health, id: string): Health => ({ items: health.items.filter(item => item.id !== id), taken: Object.fromEntries(Object.entries(health.taken).map(([date, keys]) => [date, keys.filter(key => !key.startsWith(`${id}@`))])) });

// --- Reminders ---------------------------------------------------------------
export type DoseReminder = { id: string; title: string; body: string; at: { date: string; time: string } | { day?: number; time: string } };
/** iPhone keeps at most 64 waiting notifications for an app: these, seven for the mornings, one for the evening and one for the weekly report. */
export const REMINDER_LIMIT = 55;
const message = (items: Medicine[]) => items.length === 1
  ? { title: `${items[0].name} zamanı`, body: detailText(items[0]) || 'Aldıysan Kombiqo’da işaretle.' }
  : { title: 'İlaç ve vitamin zamanı', body: items.map(item => { const detail = detailText(item); return detail ? `${item.name} (${detail})` : item.name; }).join(', ') };
/**
 * What the phone should have scheduled. Plans without an end repeat by themselves, also when the app is not opened.
 * Courses that end get one notification per dose, the soonest first; `until` is the last covered dose when not all fit.
 */
export function reminderPlan(health: Health, now: string): { reminders: DoseReminder[]; until?: string } {
  const active = health.items.filter(item => item.remind && !isOver(item, now)), endless = active.filter(item => !item.end), courses = active.filter(item => item.end);
  const reminders: DoseReminder[] = [];
  for (const time of [...new Set(endless.flatMap(item => item.times))].sort()) {
    const at = endless.filter(item => item.times.includes(time)), id = time.replace(':', '');
    if (at.every(item => item.days.length === 7)) { reminders.push({ id: `g-${id}`, ...message(at), at: { time } }); continue; }
    for (let day = 0; day < 7; day++) { const due = at.filter(item => item.days.includes(day)); if (due.length) reminders.push({ id: `h-${day}-${id}`, ...message(due), at: { day, time } }); }
  }
  const dated = new Map<string, Medicine[]>();
  for (const item of courses) for (let date = now.slice(0, 10); date <= item.end!.slice(0, 10); date = addDays(date, 1)) for (const time of item.times) {
    const at = `${date}T${time}`;
    if (at > now && planned(item, date, time) && !health.taken[date]?.includes(`${item.id}@${time}`)) dated.set(at, [...(dated.get(at) ?? []), item]);
  }
  const moments = [...dated.keys()].sort(), room = Math.max(0, REMINDER_LIMIT - reminders.length), kept = moments.slice(0, room);
  for (const at of kept) reminders.push({ id: `t-${at}`, ...message(dated.get(at)!), at: { date: at.slice(0, 10), time: at.slice(11) } });
  return { reminders: reminders.slice(0, REMINDER_LIMIT), ...(moments.length > room || reminders.length > REMINDER_LIMIT ? { until: kept[kept.length - 1] ?? now } : {}) };
}

// --- Stored record -----------------------------------------------------------
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/, MOMENT = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;
export const isHealth = (h: any): h is Health => !!h && Array.isArray(h.items) && h.items.every((item: any) => !!item && typeof item.id === 'string' && typeof item.name === 'string' && KINDS.includes(item.kind) &&
  (item.amount === undefined || typeof item.amount === 'string') && (item.food === undefined || FOODS.includes(item.food)) &&
  Array.isArray(item.days) && item.days.length > 0 && item.days.every((day: any) => Number.isInteger(day) && day >= 0 && day <= 6) &&
  Array.isArray(item.times) && item.times.length > 0 && (item.dates === undefined || (Array.isArray(item.dates) && item.dates.length > 0 && item.dates.every((date: any) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)))) && item.times.every((time: any) => typeof time === 'string' && TIME.test(time)) &&
  typeof item.start === 'string' && MOMENT.test(item.start) && (item.end === undefined || (typeof item.end === 'string' && MOMENT.test(item.end))) && typeof item.remind === 'boolean') &&
  !!h.taken && typeof h.taken === 'object' && !Array.isArray(h.taken) && Object.values(h.taken).every((keys: any) => Array.isArray(keys) && keys.every((key: any) => typeof key === 'string'));
