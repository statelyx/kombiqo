import type { Garment } from './domain';
import { typeOf, typesIn } from './wardrobe-tools';

/** The type a piece is listed under. Pieces without a known one stay together at the end. */
export const kindOf = (item: Garment) => typeOf(item) ?? 'Diğer';
/** The types present in these pieces of one category, in shop order. */
export function kindsIn(items: Garment[]): string[] {
  const known = items.length ? typesIn(items, items[0].category) : [];
  return [...known, ...new Set(items.map(kindOf).filter(kind => !known.includes(kind)))];
}
/**
 * The order of one category's pieces: a new one goes to the end. Coats and jackets keep the same types side by side, so there
 * it is the end of its own type.
 */
export const byKind = (items: Garment[]) => { if (items[0]?.category !== 'Dış giyim') return items; const order = kindsIn(items); return order.flatMap(kind => items.filter(item => kindOf(item) === kind)); };
