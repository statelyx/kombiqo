import { DISHES, FOOD_NAMES, Item, itemOf } from './dishes';
import { FOODS } from './foods';
import { Nutrition, nutrition } from './wellness';

// Reads a meal the way people write it: "kuru fasulye pilav, 2 dilim ekmek, yarım porsiyon cacık".
// Words it does not know are returned, never dropped silently, so a total is never quietly too low.
export type FoundMeal = { item: Item; grams: number };
export type ReadMeal = { found: FoundMeal[]; unknown: string[] };

export const fold = (text: string) => text.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
type Name = { id: string; words: string[] };
const wordsOf = (name: string) => fold(name).replace(/\(.*?\)/g, '').trim().split(/\s+/);
// "mercimek çorba" for "mercimek çorbası": people often leave the ending out.
const BARE: Record<string, string> = { corbasi: 'corba', dolmasi: 'dolma', sarmasi: 'sarma', boregi: 'borek', kebabi: 'kebap', pilavi: 'pilav', kizartmasi: 'kizartma', salatasi: 'salata', koftesi: 'kofte', tatlisi: 'tatli', helvasi: 'helva' };
const spoken = (words: string[]) => { const last = words[words.length - 1]; return words.length > 1 && BARE[last] ? [words, [...words.slice(0, -1), BARE[last]]] : [words]; };
const NAMES: Name[] = [
  ...Object.entries(DISHES).flatMap(([id, dish]) => [dish.name, ...(dish.also ?? [])].flatMap(name => spoken(wordsOf(name)).map(words => ({ id, words })))),
  ...Object.entries(FOODS).flatMap(([id, food]) => [food.name, ...(FOOD_NAMES[id] ?? [])].map(name => ({ id, words: wordsOf(name) }))),
];
const NUMBERS: Record<string, number> = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yarim: .5, ceyrek: .25, bucuk: .5, cift: 2, duble: 2 };
const PORTIONS = ['porsiyon', 'tabak', 'kase', 'bardak', 'sise', 'kutu', 'fincan', 'top', 'dilim', 'adet', 'tane', 'parca', 'paket', 'avuc'];
const PIECES = ['dilim', 'adet', 'tane', 'parca'];
const SKIP = new Set(['ve', 'ile', 'bir', 'biraz', 'yaninda', 'uzerine', 'ustu', 'ustune', 'yanina', 'yedim', 'ictim', 'yedik', 'attim', 'sabah', 'oglen', 'ogle', 'aksam', 'kahvaltida', 'yemegi', 'yemek', 'yemeginde', 'bugun', 'da', 'de', 'icinde', 'bol', 'orta', 'boy', 'ev', 'yapimi', 'tane', 'sicak', 'soguk', 'izgara', 'firin', 'bide', 'sonra', 'sonrasinda', 'olarak']);
// After these the next food is a separate one.
const BETWEEN = new Set(['ve', 'ile', 'yaninda', 'yanina', 'uzerine', 'ustune', 'bide', 'da', 'de', 'sonra', 'sonrasinda', 'yedim', 'ictim', 'yedik', 'attim', 'sabah', 'oglen', 'ogle', 'aksam', 'bugun']);
// Words after a food that turn it into another one: "kola zero", "tavuk göğsü tatlısı".
const CHANGES = /(i|u)$|^(zero|light|layt|diyet|max|menu)$/;
// "balık çorba", "ciğer dürüm": a raw food before one of these names a dish, not two foods.
const HEADS = new Set(['durum', 'corba', 'dolma', 'sarma', 'musakka', 'mucver', 'kizartma', 'borek', 'pide', 'kebap']);
const MADE_OF = new Set(['tavuk', 'hindi', 'kuzu', 'dana', 'kiyma', 'ciger', 'tavukBut', 'kanat', 'somon', 'levrek', 'alabalik', 'karides', 'midye', 'sucuk', 'patates', 'patlican', 'kabak', 'biber', 'mantar', 'mercimek', 'nohut', 'fasulye', 'brokoli', 'misir', 'lahana', 'enginar', 'karnabahar', 'havuc', 'domates', 'sogan', 'beyazPeynir', 'kofte', 'sis', 'tavukSis', 'balikIzgara', 'kuzuTandir', 'adana', 'ispanakYemegi', 'pirasaYemegi', 'bezelyeYemegi', 'kerevizZy', 'nohutYemegi', 'kuruFasulye']);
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
  if (word.endsWith('p') && typed.startsWith(`${word.slice(0, -1)}b`) && SUFFIX.test(typed.slice(word.length))) return 1;
  // One other letter in a short word is often another food: türlü and turşu.
  if (typed.length === word.length && word.length <= 6) return undefined;
  if (word.length >= 5 && typed.length >= 5 && typed[0] === word[0] && distance(typed, word) === 1) return 2;
  return undefined;
}
function match(words: string[], at: number): { id: string; length: number; cost: number } | undefined {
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
/** Undefined when nobody would mean the number that way, so the person is asked instead. */
function gramsOf(item: Item, { count = 1, unit }: Amount): number | undefined {
  if (unit === 'g' || unit === 'gr' || unit === 'gram' || unit === 'ml') return count;
  if (unit === 'kg' || unit === 'kilo' || unit === 'litre' || unit === 'lt') return count * 1000;
  if (unit === 'caykasigi') return count * 5;
  // Half a loaf, not half a slice.
  if (item.id === 'beyazEkmek' && !unit && count < 1) return count * LOAF;
  if (unit === 'kasik') return count * (item.id in FOODS && item.grams < 20 ? item.grams : 20);
  if (unit === 'bardak' && item.id.startsWith('kola')) return count * 200;
  const one = item.piece ?? item.one;
  if (one && ((unit && PIECES.includes(unit)) || (!unit && count > 1 && count < 100))) return count <= 100 ? count * one : undefined;
  // "200 pilav" can only be grams, "20 pilav" can be nothing we know.
  if (!unit && count >= 50) return count;
  return count > 12 ? undefined : count * item.grams;
}

// Measures whose names contain a food ("su bardağı", "çay kaşığı"), and a whole loaf sandwich.
const tidy = (text: string) => fold(text).replace(/\b(cay|tatli) kasi[gk]\w*/g, 'caykasigi').replace(/\byemek kasi[gk]\w*/g, 'kasik').replace(/\b(su|cay) barda[gk]\w*/g, 'bardak').replace(/\btam ekmek (?=(arasi )?((et|tavuk) )?doner)/g, '1.5 yarim ekmek ');
const LOAF = 200;

export function readMeal(text: string): ReadMeal {
  const found: { item: Item; grams: number | undefined; counted: boolean; typed: string }[] = [], unknown: string[] = [];
  for (const phrase of tidy(text).split(/[\n;+&]|,(?!\d)|\.(?!\d)|(?<!\d),/)) {
    const words = phrase.match(/\d+\/\d+|\d+(?:[.,]\d+)?|[a-z]+/g) ?? [];
    let amount: Amount = {}, stray: string[] = [], said: string[] = [];
    // What the word just before was part of. An amount or a word like "ve" in between starts something new.
    let before: 'food' | 'stray' | undefined;
    const first = found.length;
    const joinStray = (typed: string) => { stray[stray.length - 1] += ` ${typed}`; };
    // The food just read turns out to be half of a name we do not have: ask about all of it.
    const takeBack = (typed: string) => { stray.push(`${found.pop()!.typed} ${typed}`); before = 'stray'; };
    for (let at = 0; at < words.length;) {
      const hit = match(words, at);
      // "yarım ekmek döner" is a dish of its own, a lone "yarım" is an amount.
      if (hit && (hit.length > 1 || !(words[at] in NUMBERS))) {
        const item = itemOf(hit.id), typed = words.slice(at, at + hit.length).join(' '), measured = amount.count !== undefined || !!amount.unit, previous = found[found.length - 1];
        at += hit.length;
        if (before === 'stray' && !measured) { joinStray(typed); continue; }
        // "balık çorbası", "elma suyu": the ending ties the second food to the first.
        if (before === 'food' && !measured && hit.length === 1 && ((hit.cost === 1 && /[^aeiou](s|y)?(i|u)$/.test(typed)) || /^suyu$/.test(typed) || (HEADS.has(typed) && MADE_OF.has(previous.item.id)))) { takeBack(typed); continue; }
        found.push({ item, grams: gramsOf(item, amount), counted: measured, typed: measured ? [...said, typed].join(' ') : typed });
        amount = {}; said = []; before = 'food'; continue;
      }
      const word = words[at++];
      const number = /^\d+\/\d+$/.test(word) ? Number(word.split('/')[0]) / Number(word.split('/')[1]) : /^\d/.test(word) ? Number(word.replace(',', '.')) : NUMBERS[word];
      if (number !== undefined) { amount.count = word === 'bucuk' ? (amount.count ?? 0) + .5 : amount.count === undefined || amount.unit ? number : amount.count * number; said.push(word); before = undefined; continue; }
      const unit = ['gram', 'gr', 'g', 'kg', 'kilo', 'ml', 'litre', 'lt', 'kasik', 'caykasigi', ...PORTIONS].find(value => value === word || (value.length > 3 && same(word, value) === 1));
      if (unit) { amount.unit = unit; if (word === 'g' || word === 'gr' || word === 'gram') amount.unit = 'g'; said.push(word); before = undefined; continue; }
      if (BETWEEN.has(word)) { before = undefined; continue; }
      // "ekmeksiz", "şekersiz" say what was left out.
      if (SKIP.has(word) || /(siz|suz)$/.test(word) || word.length < 2) continue;
      if (before === 'stray') joinStray(word);
      else if (before === 'food' && (CHANGES.test(word) || MADE_OF.has(found[found.length - 1].item.id) || /l[iu]$/.test(found[found.length - 1].typed))) takeBack(word);
      else { stray.push(word); before = 'stray'; }
    }
    // An amount written after the food: "pilav 200 gram".
    const last = found[found.length - 1];
    if ((amount.count !== undefined || amount.unit) && found.length > first && !last.counted) last.grams = gramsOf(last.item, amount);
    unknown.push(...stray);
  }
  for (const { grams, typed } of found) if (grams === undefined) unknown.push(typed);
  return { found: found.flatMap(({ item, grams }) => grams !== undefined && Number.isFinite(grams) && grams > 0 ? [{ item, grams: Math.min(5000, Math.max(1, Math.round(grams))) }] : []), unknown: [...new Set(unknown)] };
}

/** Foods whose name has a word that starts like the typed one, or is a small typing mistake away from it. */
export function alike(typed: string, name: string): boolean {
  const parts = wordsOf(name);
  return fold(typed).split(/\s+/).some(word => word.length >= 2 && parts.some(part => part.startsWith(word) || (word.length >= 4 && part[0] === word[0] && distance(word, part) <= (word.length > 6 ? 2 : 1))));
}

export type Estimate = Nutrition & { spread: number };
export function estimate({ item, grams }: FoundMeal): Estimate {
  const values = nutrition(item.parts.map(([food, weight]) => ({ food, grams: weight * grams / item.grams })));
  return { ...values, spread: values.kcal * item.spread };
}
