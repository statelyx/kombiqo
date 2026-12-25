import { DISHES, FOOD_NAMES, Item, itemOf } from './dishes';
import { FOODS } from './foods';
import { Nutrition, nutrition } from './wellness';

// Reads a meal the way people write it: "kuru fasulye pilav, 2 dilim ekmek, yarım porsiyon cacık".
// Words it does not know are returned, never dropped silently, so a total is never quietly too low.
export type FoundMeal = { item: Item; grams: number };
export type ReadMeal = { found: FoundMeal[]; unknown: string[] };

export const fold = (text: string) => text.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
type Name = { id: string; words: string[] };
const NAMES: Name[] = [
  ...Object.entries(DISHES).flatMap(([id, dish]) => [dish.name, ...(dish.also ?? [])].map(name => ({ id, words: fold(name).replace(/\(.*?\)/g, '').trim().split(/\s+/) }))),
  ...Object.entries(FOODS).flatMap(([id, food]) => [food.name, ...(FOOD_NAMES[id] ?? [])].map(name => ({ id, words: fold(name).replace(/\(.*?\)/g, '').trim().split(/\s+/) }))),
];
const NUMBERS: Record<string, number> = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yarim: .5, ceyrek: .25, bucuk: .5, cift: 2, duble: 2 };
const PORTIONS = ['porsiyon', 'tabak', 'kase', 'bardak', 'sise', 'kutu', 'fincan', 'top', 'dilim', 'adet', 'tane', 'parca'];
const PIECES = ['dilim', 'adet', 'tane', 'parca'];
const SKIP = new Set(['ve', 'ile', 'bir', 'biraz', 'yaninda', 'uzerine', 'ustu', 'ustune', 'yanina', 'yedim', 'ictim', 'yedik', 'attim', 'sabah', 'oglen', 'ogle', 'aksam', 'kahvaltida', 'yemegi', 'yemek', 'yemeginde', 'bugun', 'da', 'de', 'icinde', 'bol', 'orta', 'boy', 'ev', 'yapimi', 'tane', 'sicak', 'soguk', 'izgara', 'firin', 'bide', 'sonra', 'sonrasinda', 'olarak']);
const SUFFIX = /^(lar|ler)?(y|s|n)?(i|u)?(n|m)?(li|lu|le|la|e|a|de|da|den|dan|te|ta)?$/;

function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    previous = row;
  }
  return previous[b.length];
}
// 0 is the same word, 1 the same word with a Turkish ending, 2 a small typing mistake.
function same(typed: string, word: string): number | undefined {
  if (typed === word) return 0;
  if (typed.startsWith(word) && word.length >= 2 && SUFFIX.test(typed.slice(word.length))) return 1;
  if (word.endsWith('k') && typed.startsWith(`${word.slice(0, -1)}g`) && SUFFIX.test(typed.slice(word.length))) return 1;
  if (word.length >= 5 && typed.length >= 5 && typed[0] === word[0] && distance(typed, word) === 1) return 2;
  return undefined;
}
function match(words: string[], at: number): { id: string; length: number } | undefined {
  let best: { id: string; length: number; cost: number } | undefined;
  for (const { id, words: name } of NAMES) {
    if (at + name.length > words.length) continue;
    let cost = 0;
    for (let index = 0; index < name.length && cost < 100; index++) cost += same(words[at + index], name[index]) ?? 100;
    if (cost < 100 && (!best || name.length > best.length || (name.length === best.length && cost < best.cost))) best = { id, length: name.length, cost };
  }
  return best;
}

type Amount = { count?: number; unit?: string };
function gramsOf(item: Item, { count = 1, unit }: Amount): number {
  if (unit === 'g' || unit === 'gr' || unit === 'gram' || unit === 'ml') return count;
  if (unit === 'kg' || unit === 'litre' || unit === 'lt') return count * 1000;
  if (unit === 'caykasigi') return count * 5;
  // Half a loaf, not half a slice.
  if (item.id === 'beyazEkmek' && !unit && count < 1) return count * LOAF;
  if (unit === 'kasik') return count * (item.id in FOODS && item.grams < 20 ? item.grams : 20);
  if (item.piece && ((unit && PIECES.includes(unit)) || (!unit && count > 1))) return count * item.piece;
  return count * item.grams;
}

// Measures whose names contain a food ("su bardağı", "çay kaşığı"), and a whole loaf sandwich.
const tidy = (text: string) => fold(text).replace(/\b(cay|tatli) kasi[gk]\w*/g, 'caykasigi').replace(/\byemek kasi[gk]\w*/g, 'kasik').replace(/\b(su|cay) barda[gk]\w*/g, 'bardak').replace(/\btam ekmek (?=(arasi )?((et|tavuk) )?doner)/g, '1.5 yarim ekmek ');
const LOAF = 200;

export function readMeal(text: string): ReadMeal {
  const found: (FoundMeal & { counted: boolean })[] = [], unknown: string[] = [];
  for (const phrase of tidy(text).split(/[\n;+&]|,(?!\d)|\.(?!\d)|(?<!\d),/)) {
    const words = phrase.match(/\d+\/\d+|\d+(?:[.,]\d+)?|[a-z]+/g) ?? [];
    let amount: Amount = {}, stray: string[] = [];
    const first = found.length;
    for (let at = 0; at < words.length;) {
      const hit = match(words, at);
      // "yarım ekmek döner" is a dish of its own, a lone "yarım" is an amount.
      if (hit && (hit.length > 1 || !(words[at] in NUMBERS))) {
        const item = itemOf(hit.id);
        found.push({ item, grams: gramsOf(item, amount), counted: amount.count !== undefined });
        amount = {}; at += hit.length; continue;
      }
      const word = words[at++];
      const number = /^\d+\/\d+$/.test(word) ? Number(word.split('/')[0]) / Number(word.split('/')[1]) : /^\d/.test(word) ? Number(word.replace(',', '.')) : NUMBERS[word];
      if (number !== undefined) { amount.count = word === 'bucuk' ? (amount.count ?? 0) + .5 : amount.count === undefined || amount.unit ? number : amount.count * number; continue; }
      const unit = ['gram', 'gr', 'g', 'kg', 'ml', 'litre', 'lt', 'kasik', 'caykasigi', ...PORTIONS].find(value => value === word || (value.length > 3 && same(word, value) === 1));
      if (unit) { amount.unit = unit; if (word === 'g' || word === 'gr' || word === 'gram') amount.unit = 'g'; continue; }
      // "ekmeksiz", "şekersiz" say what was left out.
      if (SKIP.has(word) || /(siz|suz)$/.test(word) || word.length < 2) continue;
      stray.push(word);
    }
    // An amount written after the food: "pilav 200 gram".
    const last = found[found.length - 1];
    if ((amount.count !== undefined || amount.unit) && found.length > first && !last.counted) last.grams = gramsOf(last.item, amount);
    unknown.push(...stray);
  }
  return { found: found.filter(({ grams }) => Number.isFinite(grams) && grams > 0).map(({ item, grams }) => ({ item, grams: Math.min(5000, Math.round(grams)) })), unknown: [...new Set(unknown)] };
}

export type Estimate = Nutrition & { spread: number };
export function estimate({ item, grams }: FoundMeal): Estimate {
  const values = nutrition(item.parts.map(([food, weight]) => ({ food, grams: weight * grams / item.grams })));
  return { ...values, spread: values.kcal * item.spread };
}
