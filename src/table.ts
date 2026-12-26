import { AvoidId, avoidedIn } from './avoid';
import { DISHES, itemOf } from './dishes';
import { CATEGORIES } from './food-catalog';
import { FOODS, Meal, SLOTS, Slot } from './foods';

// What the person already eats and what they have or like. The menu is built from these first.
export type Eaten = { id: string; grams: number };
export type Table = { usual: Partial<Record<Slot, Eaten[]>>; likes: string[] };

/** The same food written twice is one line with the sum. */
export function merged(list: Eaten[]): Eaten[] {
  const sums = new Map<string, number>();
  for (const { id, grams } of list) sums.set(id, (sums.get(id) ?? 0) + grams);
  return [...sums].map(([id, grams]) => ({ id, grams }));
}

/** A dish or a food as plain ingredients. */
export function ingredients(id: string, grams: number): { food: string; grams: number }[] {
  const item = itemOf(id);
  return item.parts.map(([food, weight]) => ({ food, grams: weight * grams / item.grams }));
}
const idsOf = (category: string) => CATEGORIES.find(entry => entry.name === category)!.ids;
const DRINKS = new Set(idsOf('İçecek')), SALAD = new Set([...idsOf('Sebze'), ...idsOf('Salata ve meze'), ...idsOf('Çorba')]);
export const isDrink = (id: string) => DRINKS.has(id);
// Recorded when eaten, but never planned: sweets, crisps, sugary drinks and alcohol.
const UNPLANNED = new Set([...idsOf('Tatlı'), 'cips', 'kola', 'bira', 'sarap', 'helva', 'recel', 'kurabiye', 'kolaSekersiz', 'raki']);
export const isPlanned = (id: string) => !UNPLANNED.has(id);

// The foods our own recipes are made of, grouped to be ticked. Oil, onion and salad greens are taken for granted.
const STAPLES = new Set(['zeytinyagi', 'sogan', 'domates', 'salatalik', 'marul', 'biber', 'havuc', 'bal']);
export const LIKES: [title: string, ids: string[]][] = [
  ['Kahvaltılık ve süt', ['yumurta', 'beyazPeynir', 'yogurt', 'suzme', 'sut', 'kefir', 'zeytin', 'yulaf', 'fistikEzmesi']],
  ['Et, tavuk, balık', ['tavuk', 'tavukBut', 'hindi', 'kiyma', 'somon', 'levrek', 'ton']],
  ['Baklagil ve soya', ['mercimek', 'nohut', 'fasulye', 'bezelye', 'tofu', 'soyaSutu']],
  ['Tahıl ve ekmek', ['ekmek', 'bulgur', 'pirinc', 'makarna', 'patates']],
  ['Sebze', ['ispanak', 'brokoli', 'kabak', 'tazeFasulye', 'avokado']],
  ['Meyve', ['elma', 'muz', 'portakal', 'cilek', 'armut', 'uzum', 'hurma']],
  ['Kuruyemiş', ['ceviz', 'badem', 'findik', 'cekirdek']],
];
/** How much of a recipe is on the person's list, 0 to 1. */
export function liked(meal: Meal, likes: string[]): number {
  const asked = meal.parts.map(([id]) => id).filter(id => !STAPLES.has(id));
  return asked.length ? asked.filter(id => likes.includes(id)).length / asked.length : 1;
}

const EXTRA: Record<Slot, { fresh: string[]; protein: string[] }> = {
  'Kahvaltı': { fresh: ['domates', 'salatalik'], protein: ['yumurta', 'suzme', 'tofu'] },
  'Öğle': { fresh: ['cobanSalata'], protein: ['yogurt', 'nohut'] },
  'Akşam': { fresh: ['cobanSalata'], protein: ['yogurt', 'nohut'] },
  'Ara öğün': { fresh: ['elma'], protein: ['suzme', 'badem'] },
};
const joined = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ve ${names[names.length - 1]}`;
const nameOf = (ids: string[]) => { const text = joined(ids.map(id => itemOf(id).name.replace(/ \(.*?\)/g, '')).map((name, index) => index ? name.toLocaleLowerCase('tr') : name)); return text; };

/** The person's own meal for a slot, as it is and rounded out with something fresh or with protein. */
export function ownMeals(slot: Slot, table: Table | undefined, fits: (meal: Meal) => boolean): Meal[] {
  const base = merged(table?.usual[slot] ?? []).filter(({ id }) => isPlanned(id)).map(({ id, grams }): [string, number] => [id, grams]).filter(part => fits({ id: '', name: '', slot, parts: [part] }));
  if (!base.some(([id]) => !isDrink(id))) return [];
  const has = new Set(base.map(([id]) => id)), foods = new Set(base.flatMap(([id, grams]) => ingredients(id, grams).map(part => part.food)));
  const make = (key: string, extra: string[]): Meal => ({ id: `o-${slot}-${key}`, name: nameOf([...base.map(([id]) => id), ...extra]), slot, own: true, parts: [...base, ...extra.map((id): [string, number] => [id, itemOf(id).grams])] });
  const usable = (ids: string[]) => ids.filter(id => !has.has(id) && !foods.has(id) && fits(make('', [id])));
  const fresh = base.some(([id]) => SALAD.has(id)) ? [] : usable(EXTRA[slot].fresh), protein = usable(EXTRA[slot].protein).slice(0, 1);
  return [make('kendi', []), ...(fresh.length ? [make('taze', fresh)] : []), ...(protein.length ? [make('protein', protein)] : [])];
}

export const avoidedFoods = (id: string, avoid: AvoidId[]) => avoidedIn(itemOf(id).parts.map(([food]) => food), avoid);
const known = (id: any) => typeof id === 'string' && (Object.hasOwn(FOODS, id) || Object.hasOwn(DISHES, id));
export const isTable = (t: any): t is Table => !!t && typeof t === 'object' && Array.isArray(t.likes) && t.likes.every((id: any) => typeof id === 'string' && Object.hasOwn(FOODS, id)) && !!t.usual && typeof t.usual === 'object' && !Array.isArray(t.usual) &&
  Object.entries(t.usual).every(([slot, list]: [string, any]) => SLOTS.includes(slot as Slot) && Array.isArray(list) && list.every(entry => entry && known(entry.id) && Number.isFinite(entry.grams) && entry.grams > 0));
