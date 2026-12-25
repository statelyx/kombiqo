import type { Garment } from './domain';
import type { Kind } from './style-library';
import { traits } from './stylist';

// What a jacket or coat is called in a shop, in the order a shop would hang them. The stylist decides the kind, so both always agree.
const OUTER: [string, Kind, RegExp?][] = [['Palto', 'kaban', /palto|kaşe/], ['Kaban', 'kaban'], ['Trençkot', 'trenckot'], ['Şişme mont', 'sisme', /şişme|puf/], ['Mont', 'sisme'], ['Deri ceket', 'deri'], ['Denim ceket', 'denim'], ['Blazer', 'blazer'], ['Bomber', 'bomber'], ['Ceket', 'ceket'], ['Polar', 'polar'], ['Yağmurluk', 'yagmurluk']];
/** The kind a piece is listed under: palto, kaban, deri ceket... for outerwear, its type for everything else. */
export function kindOf(item: Garment): string {
  if (item.category !== 'Dış giyim') return item.subtype || 'Diğer';
  const { kind } = traits(item), text = `${item.subtype ?? ''} ${item.name}`.toLocaleLowerCase('tr');
  return OUTER.find(([, own, says]) => own === kind && (!says || says.test(text)))?.[0] ?? 'Ceket';
}
const place = (kind: string) => { const at = OUTER.findIndex(([name]) => name === kind); return at < 0 ? OUTER.length : at; };
/** The kinds present, shop order first. */
export const kindsIn = (items: Garment[]) => [...new Set(items.map(kindOf))].sort((a, b) => place(a) - place(b) || Number(a === 'Diğer') - Number(b === 'Diğer'));
/** Pieces of one category with the same kinds side by side. */
export const byKind = (items: Garment[]) => { const order = kindsIn(items); return order.flatMap(kind => items.filter(item => kindOf(item) === kind)); };
