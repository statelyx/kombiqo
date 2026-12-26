import { itemOf } from './dishes';
import { Range, Routine, Session, burned, isRoutine, sumRanges, weekSessions } from './moves';
import { Eaten, Table, ingredients, isDrink, isTable, liked, ownMeals } from './table';
import { AVOIDS, AvoidId, avoidedIn } from './avoid';
import { Contains, FOODS, MEALS, Meal, SLOTS, Slot } from './foods';

// Nutrition and goal planning for healthy adults. Everything here is arithmetic on the person's own
// entries and runs on the device. The limits below are deliberate: see docs/wellness.md.
export const SEXES = ['Kadın', 'Erkek', 'Belirtmek istemiyorum'] as const;
export const ACTIVITIES = [
  { label: 'Çoğunlukla oturuyorum', factor: 1.2 }, { label: 'Biraz hareketliyim', factor: 1.375 },
  { label: 'Haftada 3–5 gün spor', factor: 1.55 }, { label: 'Hemen her gün yoğun spor', factor: 1.725 },
];
export const GOALS = { ince: 'Daha ince', fit: 'Daha sıkı ve formda', kas: 'Daha kaslı', koru: 'Böyle iyiyim' } as const;
export const DIETS = ['Her şeyi yerim', 'Vejetaryen', 'Vegan'] as const;
export type Goal = keyof typeof GOALS;
export type Nutrition = { kcal: number; protein: number; carbs: number; fat: number };
// `spread` is how many kcal a dish estimate may reasonably be off, either way.
export type Entry = Nutrition & { id: string; name: string; meal?: string; spread?: number };
export type DayLog = { entries: Entry[]; water: number; habits: string[]; meals?: Partial<Record<Slot, string>> };
export type Wellness = {
  height: number; age: number; sex: typeof SEXES[number]; activity: number; goal: Goal; target?: number; pace: number;
  diet: typeof DIETS[number]; avoid: AvoidId[]; care: boolean; startWeight: number; table?: Table; routine?: Routine; weights: { date: string; kg: number }[]; days: Record<string, DayLog>;
};

export const WATER_GLASSES = 8;
const KCAL_PER_KG = 7700;
const MIN_BMI = 18.5, MAX_GAIN_BMI = 30, KEEP_DAYS = 120;
const FLOOR = { 'Kadın': 1200, 'Erkek': 1500, 'Belirtmek istemiyorum': 1500 };
const OFFSET = { 'Kadın': -161, 'Erkek': 5, 'Belirtmek istemiyorum': -78 };

export const parseNumber = (value: string) => value.trim() ? Number(value.trim().replace(',', '.')) : NaN;
export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;
export const currentWeight = (w: Wellness) => w.weights.length ? w.weights[w.weights.length - 1].kg : w.startWeight;
export const tr = (value: number, digits = 1) => String(Math.round(value * 10 ** digits) / 10 ** digits).replace('.', ',');
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
export const weekFrom = (date: string) => Array.from({ length: 7 }, (_, index) => addDays(date, index));
export const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

// Calorie targets are only offered to adults without a condition that needs a professional's plan.
export const guided = (w: Wellness) => w.age >= 18 && !w.care;

export function validateWellness(w: Pick<Wellness, 'height' | 'age' | 'goal' | 'target' | 'care'>, kg: number): string {
  if (!Number.isInteger(w.age) || w.age < 13 || w.age > 100) return 'Yaşını 13 ile 100 arasında yaz.';
  if (!Number.isFinite(w.height) || w.height < 120 || w.height > 230) return 'Boyunu santimetre olarak, 120 ile 230 arasında yaz.';
  if (!Number.isFinite(kg) || kg < 30 || kg > 300) return 'Kilonu 30 ile 300 arasında yaz.';
  if (w.age < 18 || w.care) return '';
  const lowest = Math.ceil(MIN_BMI * (w.height / 100) ** 2 * 10) / 10;
  if (w.goal === 'ince') {
    if (kg <= lowest) return 'Şu anki kilon boyuna göre zaten alt sınırda. Kilo verme planı hazırlayamayız; başka bir hedef seçebilirsin.';
    if (!Number.isFinite(w.target) || w.target! >= kg) return 'Hedef kilon şu anki kilondan düşük olmalı.';
    if (w.target! < lowest) return `Boyuna göre sağlıklı alt sınır yaklaşık ${tr(lowest)} kg. Hedefini bunun altına indirme.`;
  }
  if (w.goal === 'kas') {
    const highest = Math.floor(MAX_GAIN_BMI * (w.height / 100) ** 2 * 10) / 10;
    if (kg >= highest) return 'Bu kiloda kilo alma planı önermiyoruz. "Daha sıkı ve formda" hedefi sana daha uygun.';
    if (!Number.isFinite(w.target) || w.target! <= kg) return 'Hedef kilon şu anki kilondan yüksek olmalı.';
    if (w.target! > highest) return `Hedefini en fazla ${tr(highest)} kg yapabilirsin.`;
  }
  return '';
}

/** After the height is corrected, a target that is no longer healthy for it moves to the nearest one that is. */
export function fitTarget(w: Wellness): Wellness {
  if (w.target === undefined) return w;
  const square = (w.height / 100) ** 2;
  if (w.goal === 'ince') return { ...w, target: Math.max(w.target, Math.ceil(MIN_BMI * square * 10) / 10) };
  if (w.goal === 'kas') return { ...w, target: Math.min(w.target, Math.floor(MAX_GAIN_BMI * square * 10) / 10) };
  return w;
}

export type Targets = Nutrition & { resting: number; daily: number; weekly: number; limited: boolean };
export function targets(w: Wellness): Targets {
  const kg = currentWeight(w);
  // Mifflin-St Jeor (1990), the middle of both constants when sex is not given.
  const resting = 10 * kg + 6.25 * w.height - 5 * w.age + OFFSET[w.sex];
  const daily = resting * ACTIVITIES[w.activity].factor;
  const losing = w.goal === 'ince' && w.target! < kg, gaining = w.goal === 'kas' && w.target! > kg;
  const wanted = losing ? -w.pace * KCAL_PER_KG / 7 : gaining ? 250 : 0;
  // Never more than a quarter below daily needs, and never under the floor.
  const lowest = losing ? Math.min(daily, Math.max(FLOOR[w.sex], daily * .75)) : 0;
  const kcal = Math.round(Math.max(daily + wanted, lowest) / 10) * 10;
  // Protein follows body weight, capped at a BMI of 25 so it stays reasonable at higher weights.
  const protein = Math.min(kg, 25 * (w.height / 100) ** 2) * (w.goal === 'koru' ? 1.2 : 1.6);
  const fat = kcal * .3 / 9;
  return { kcal, protein: Math.round(protein), fat: Math.round(fat), carbs: Math.round((kcal - protein * 4 - fat * 9) / 4),
    resting: Math.round(resting), daily: Math.round(daily), weekly: losing || gaining ? (kcal - daily) * 7 / KCAL_PER_KG : 0, limited: losing && daily + wanted < lowest - 5 };
}

// --- How long it may take ---------------------------------------------------

// A straight 7,700 kcal per kg is the fast end. The slow end is our own margin for a body that adapts and for
// days that go differently: three quarters of the menu's effect and half of the workouts'. On average 28% of
// added activity is offset elsewhere in the day (Careau et al. 2021, 1,754 adults).
const SLOW_MENU = .75, SLOW_MOVES = .5;
/** Workouts are already inside the daily need of someone who said they do sports every week. */
export const movesCounted = (w: Wellness) => w.activity >= 2;
export const sessions = (w: Wellness): (Session | undefined)[] => w.routine ? weekSessions(w.goal, w.routine) : [];
export const weekBurn = (w: Wellness): Range => sumRanges(sessions(w).flatMap(session => session ? [burned(session, currentWeight(w))] : []));
/** Weeks to a weight, fastest first. Undefined when there is no change to expect. */
export function weeksTo(w: Wellness, kg: number, withMoves: boolean): Range | undefined {
  const { weekly } = targets(w), distance = Math.abs(kg - currentWeight(w));
  if (!weekly) return undefined;
  // Workouts speed up losing only. When gaining, they are what turns the surplus into muscle.
  const [low, high] = withMoves && w.goal === 'ince' && !movesCounted(w) ? weekBurn(w) : [0, 0];
  const fast = Math.abs(weekly) + high / KCAL_PER_KG, slow = Math.abs(weekly) * SLOW_MENU + low * SLOW_MOVES / KCAL_PER_KG;
  const weeks: Range = [Math.max(1, Math.ceil(distance / fast)), Math.max(1, Math.ceil(distance / slow))];
  return weeks[1] > weeks[0] ? weeks : [weeks[0], weeks[0] + 1];
}
/** What the person says they eat on a normal day. */
export function usualDay(w: Wellness): (Nutrition & { spread: number; slots: number }) | undefined {
  const lists = Object.values(w.table?.usual ?? {}).filter((list): list is Eaten[] => !!list?.length), parts = lists.flat().map(({ id, grams }) => ({ food: id, grams }));
  return parts.length ? { ...nutrition(parts), spread: spreadOf(parts), slots: lists.length } : undefined;
}

export type Milestone = { kg: number; done: boolean; weeks?: Range };
export function milestones(w: Wellness): Milestone[] {
  if (w.target === undefined || (w.goal !== 'ince' && w.goal !== 'kas')) return [];
  const kg = currentWeight(w), down = w.goal === 'ince';
  const count = Math.max(1, Math.min(4, Math.round(Math.abs(w.target - w.startWeight))));
  return Array.from({ length: count }, (_, index) => {
    const goal = w.startWeight + (w.target! - w.startWeight) * (index + 1) / count;
    const done = down ? kg <= goal + .05 : kg >= goal - .05;
    return { kg: goal, done, weeks: done ? undefined : weeksTo(w, goal, !!w.routine) };
  });
}

// --- Meals ------------------------------------------------------------------

export type Part = { food: string; grams: number };
export const nutrition = (parts: Part[]): Nutrition => parts.flatMap(({ food, grams }) => ingredients(food, grams)).reduce((sum, { food, grams }) => {
  const [kcal, protein, carbs, fat] = FOODS[food].per100.map(value => value * grams / 100);
  return { kcal: sum.kcal + kcal, protein: sum.protein + protein, carbs: sum.carbs + carbs, fat: sum.fat + fat };
}, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
export const total = (list: Nutrition[]): Nutrition => list.reduce((sum, item) => ({ kcal: sum.kcal + item.kcal, protein: sum.protein + item.protein, carbs: sum.carbs + item.carbs, fat: sum.fat + item.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
// How far the parts that are recipes of ours may be off, in kcal.
export const spreadOf = (parts: Part[]) => parts.reduce((sum, part) => sum + nutrition([part]).kcal * itemOf(part.food).spread, 0);
export function amount({ food, grams }: Part): string {
  if (!FOODS[food]) { const { piece, grams: portion } = itemOf(food); return piece ? `${tr(grams / piece)}\u00a0adet` : `${tr(grams / portion, 2)}\u00a0porsiyon`; }
  const { unit, portion } = FOODS[food];
  return unit ? `${grams / portion}\u00a0${unit}` : `${grams}\u00a0g`;
}

export function mealFits(meal: Meal, w: Pick<Wellness, 'diet' | 'avoid'>): boolean {
  const blocked = new Set<Contains>([...(w.diet === 'Her şeyi yerim' ? [] : ['et', 'balık'] as Contains[]), ...(w.diet === 'Vegan' ? ['süt', 'yumurta', 'bal'] as Contains[] : [])]);
  const foods = meal.parts.flatMap(([id, grams]) => ingredients(id, grams).map(part => part.food));
  return !avoidedIn(foods, w.avoid).length && foods.every(food => !FOODS[food].contains?.some(value => blocked.has(value)));
}
const SHARE: Record<Slot, number> = { 'Kahvaltı': .25, 'Öğle': .32, 'Akşam': .3, 'Ara öğün': .13 };
export type PlannedMeal = { meal: Meal; parts: Part[]; nutrition: Nutrition & { spread?: number } };
// A dish grows by quarter portions or by pieces, a food by its own step. Drinks stay as they are.
const stepOf = (id: string) => { if (FOODS[id]) return FOODS[id].step ?? 5; const { piece, grams } = itemOf(id); return piece ?? grams / 4; };
function portioned(meal: Meal, kcal: number): PlannedMeal {
  const all = meal.parts.map(([food, grams]) => ({ food, grams })), fixed = nutrition(all.filter(part => isDrink(part.food) && meal.own)).kcal;
  const scale = Math.max(.5, Math.min(meal.own ? 2 : 2.5, (kcal - fixed) / Math.max(1, nutrition(all).kcal - fixed)));
  const parts = all.map(part => { if (meal.own && isDrink(part.food)) return part; const step = stepOf(part.food); return { food: part.food, grams: Math.max(step, Math.round(part.grams * scale / step) * step) }; });
  const spread = spreadOf(parts);
  return { meal, parts, nutrition: { ...nutrition(parts), ...(spread ? { spread } : {}) } };
}
const own = (w: Wellness, slot: Slot) => ownMeals(slot, w.table, meal => mealFits(meal, w));
// Recipes made of what the person has or likes come first.
const recipes = (w: Wellness, slot: Slot) => { const all = MEALS.filter(meal => meal.slot === slot && mealFits(meal, w)), likes = w.table?.likes; return likes?.length ? all.sort((a, b) => liked(b, likes) - liked(a, likes)) : all; };
const options = (w: Wellness, slot: Slot) => [...own(w, slot), ...recipes(w, slot)];
/** Recipes to draw from: those fully on the person's list, or the four closest to it. */
function pool(w: Wellness, slot: Slot): Meal[] {
  const all = recipes(w, slot), likes = w.table?.likes;
  if (!likes?.length) return all;
  const full = all.filter(meal => liked(meal, likes) === 1);
  return full.length >= 4 ? full : all.slice(0, 4);
}

// Each day looks at a different window of suitable meals and keeps the set closest to the targets. Every other
// time a slot prefers the person's own meal, so the week stays familiar without being the same every day.
// Meals the person swapped in stay as chosen. A slot with nothing suitable is left out, see `emptySlots`.
export function dayMenu(w: Wellness, date: string): PlannedMeal[] {
  const goal = targets(w), day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000), chosen = w.days[date]?.meals ?? {};
  const choices = SLOTS.map((slot, index) => ({ slot, index, all: options(w, slot) })).filter(({ all }) => all.length).map(({ slot, index, all }) => {
    const fixed = all.find(meal => meal.id === chosen[slot]), mine = own(w, slot), from = pool(w, slot), turn = (day + index) % 2 === 0;
    const some = from.length <= 5 ? from : [0, 1, 2, 3, 4].map(step => from[(day * 3 + step) % from.length]);
    const window = fixed ? [fixed] : mine.length && (turn || !some.length) ? mine : some;
    return window.map(meal => portioned(meal, goal.kcal * SHARE[slot]));
  });
  let best: PlannedMeal[] = [], bestMiss = Infinity;
  const visit = (index: number, picked: PlannedMeal[]) => {
    if (index === choices.length) {
      const sum = total(picked.map(entry => entry.nutrition));
      const miss = Math.abs(sum.kcal - goal.kcal) + Math.max(0, goal.protein - sum.protein) * 6;
      if (miss < bestMiss) { bestMiss = miss; best = picked; }
      return;
    }
    for (const entry of choices[index]) visit(index + 1, [...picked, entry]);
  };
  visit(0, []);
  return best;
}
export const emptySlots = (w: Wellness): Slot[] => SLOTS.filter(slot => !options(w, slot).length);
export const canSwap = (w: Wellness, slot: Slot) => options(w, slot).length > 1;
export function swapMeal(w: Wellness, date: string, slot: Slot): Wellness {
  const menu = dayMenu(w, date), all = options(w, slot);
  const meals = Object.fromEntries(menu.map(entry => [entry.meal.slot, entry.meal.id])) as Record<Slot, string>;
  const at = all.findIndex(meal => meal.id === meals[slot]);
  return editDay(w, date, day => ({ ...day, meals: { ...meals, [slot]: all[(at + 1) % all.length].id } }));
}

// --- Daily record -----------------------------------------------------------

export const dayLog = (w: Wellness, date: string): DayLog => w.days[date] ?? { entries: [], water: 0, habits: [] };
export function editDay(w: Wellness, date: string, change: (day: DayLog) => DayLog): Wellness {
  const kept = Object.entries(w.days).filter(([key]) => key >= addDays(date, -KEEP_DAYS));
  return { ...w, days: { ...Object.fromEntries(kept), [date]: change(dayLog(w, date)) } };
}
export function logWeight(w: Wellness, date: string, kg: number): Wellness {
  return { ...w, weights: [...w.weights.filter(entry => entry.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date)).slice(-365) };
}

const entryId = () => `y-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
export const isEaten = (w: Wellness, date: string, slot: Slot) => dayLog(w, date).entries.some(entry => entry.meal === slot);
/** Marks a planned meal as eaten, or takes the mark back. The day keeps the menu it had at that moment. */
export function toggleMeal(w: Wellness, date: string, planned: PlannedMeal): Wellness {
  const { meal } = planned, done = isEaten(w, date, meal.slot), menu = dayMenu(w, date);
  return editDay(w, date, day => ({ ...day,
    entries: done ? day.entries.filter(entry => entry.meal !== meal.slot) : [...day.entries, { ...planned.nutrition, id: entryId(), name: meal.name, meal: meal.slot }],
    meals: Object.fromEntries(menu.map(item => [item.meal.slot, item.meal.id])) }));
}
// The hour after which a meal is no longer the next one.
const UNTIL: [Slot, number][] = [['Kahvaltı', 11], ['Öğle', 15], ['Ara öğün', 18], ['Akşam', 24]];
export function nextMeal(w: Wellness, date: string, hour: number): PlannedMeal | undefined {
  const menu = dayMenu(w, date);
  return UNTIL.filter(([slot, until]) => hour < until && !isEaten(w, date, slot)).flatMap(([slot]) => menu.find(entry => entry.meal.slot === slot) ?? [])[0];
}

export type Habit = { id: string; title: string; detail: string };
export type Workout = { title: string; detail: string; rest?: boolean };
const WALK: Workout = { title: 'Tempolu yürüyüş · 30 dk', detail: 'Konuşabildiğin ama şarkı söyleyemediğin bir tempo yeterli.' };
const LONG_WALK: Workout = { title: 'Uzun yürüyüş · 45 dk', detail: 'Bisiklet veya yüzme de olur.' };
const REST: Workout = { title: 'Dinlenme günü', detail: '10 dakika hafif esneme yap, gün içinde ayağa kalk.', rest: true };
const FULL: Workout = { title: 'Tüm vücut kuvvet · 30 dk', detail: 'Çömelme, şınav (dizden olabilir), kalça köprüsü, plank. 3 tur, 8–12 tekrar.' };
const UPPER: Workout = { title: 'Üst vücut kuvvet · 40 dk', detail: 'Şınav, ağırlıkla çekiş, omuz pres, plank. 3–4 set, 8–12 tekrar.' };
const LOWER: Workout = { title: 'Alt vücut kuvvet · 40 dk', detail: 'Çömelme, hamle adımı, kalça köprüsü, baldır yükseltme. 3–4 set, 8–12 tekrar.' };
export const WORKOUTS: Record<Goal, Workout[]> = {
  ince: [FULL, WALK, REST, FULL, WALK, LONG_WALK, REST],
  fit: [FULL, WALK, FULL, REST, FULL, LONG_WALK, REST],
  kas: [UPPER, LOWER, REST, UPPER, LOWER, WALK, REST],
  koru: [WALK, FULL, WALK, REST, FULL, LONG_WALK, REST],
};
export const rangeText = ([low, high]: Range, step = 10) => { const round = (value: number) => Math.round(value / step) * step, [a, b] = [round(low), round(high)]; return a === b ? String(a) : `${a}–${b}`; };
/** The workout of a day: from the person's own hours when they gave them, otherwise the general week. */
export function workoutOn(w: Wellness, date: string): Workout & { session?: Session } {
  if (!w.routine) return WORKOUTS[w.goal][weekday(date)];
  const session = sessions(w)[weekday(date)];
  return session ? { title: session.title, detail: `${session.time} · fazladan yaklaşık ${rangeText(burned(session, currentWeight(w)))} kcal`, session } : REST;
}
export function habits(w: Wellness, date: string): Habit[] {
  const workout = workoutOn(w, date);
  return [
    guided(w) ? { id: 'hareket', title: workout.title, detail: workout.detail } : { id: 'hareket', title: 'Bugün hareket ettim', detail: 'Sana uygun hareketi doktorun veya antrenörünle belirle.' },
    { id: 'sebze', title: 'Her ana öğünde sebze', detail: 'Tabağının yarısını sebzeye ayırmayı dene.' },
    { id: 'uyku', title: '7 saat ve üzeri uyku', detail: 'Dün geceyi işaretle.' },
  ];
}
export function weekProgress(w: Wellness, date: string): number {
  return Array.from({ length: 7 }, (_, index) => dayLog(w, addDays(date, -index)).habits.length).reduce((sum, count) => sum + count, 0);
}

// --- Stored record safety ---------------------------------------------------

const isDate = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isAmount = (value: any) => Number.isFinite(value) && value >= 0;
export const isWellness = (w: any): w is Wellness =>
  !!w && [w.height, w.age, w.startWeight, w.pace].every(value => Number.isFinite(value) && value > 0) && SEXES.includes(w.sex) &&
  !!ACTIVITIES[w.activity] && Object.keys(GOALS).includes(w.goal) && DIETS.includes(w.diet) && typeof w.care === 'boolean' &&
  (w.table === undefined || isTable(w.table)) && (w.routine === undefined || isRoutine(w.routine)) &&
  (!guided(w) || !['ince', 'kas'].includes(w.goal) || Number.isFinite(w.target)) &&
  Array.isArray(w.avoid) && w.avoid.every((value: any) => AVOIDS.includes(value)) &&
  Array.isArray(w.weights) && w.weights.every((entry: any) => entry && isDate(entry.date) && Number.isFinite(entry.kg) && entry.kg > 0) &&
  !!w.days && typeof w.days === 'object' && !Array.isArray(w.days) && Object.entries(w.days).every(([date, day]: [string, any]) => isDate(date) && !!day && isAmount(day.water) &&
    Array.isArray(day.habits) && day.habits.every((id: any) => typeof id === 'string') && (day.meals === undefined || (!!day.meals && typeof day.meals === 'object')) &&
    Array.isArray(day.entries) && day.entries.every((entry: any) => entry && typeof entry.id === 'string' && typeof entry.name === 'string' && [entry.kcal, entry.protein, entry.carbs, entry.fat, entry.spread ?? 0].every(isAmount)));
