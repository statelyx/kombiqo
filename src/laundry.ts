import { AppData, Category, Garment, Outfit } from './domain';
import { Kind } from './style-library';
import { traits } from './stylist';

// The laundry basket. A piece in it (`laundry`) is never suggested until it is clean again. Rules and sources: docs/laundry.md.

const WASHABLE: Category[] = ['Üstler', 'Altlar', 'Elbiseler'];
/** What touches the body and goes in the wash by itself. A coat or a scarf goes in only when the person puts it there. */
export const washable = (item: Garment) => WASHABLE.includes(item.category);

/** Wears before a wash is worth asking about, after the American Cleaning Institute. It only preselects; the person decides. */
const WEARS: Partial<Record<Kind, number>> = { tisort: 1, atlet: 1, body: 1, tayt: 1, esofman: 1, gomlek: 2, polo: 2, bluz: 2, sort: 2 };
export function wearsBeforeWash(item: Garment): number {
  const { kind, fabric } = traits(item);
  return item.category !== 'Altlar' && item.colorName === 'Beyaz' || fabric === 'saten' ? 1 : WEARS[kind] ?? 3;
}
/** Wears since the last wash. Unknown for a piece worn before this was counted, which is then taken as clean. */
export const wearsSinceWash = (item: Garment) => Math.max(0, (item.wearCount ?? 0) - (item.washedAt ?? item.wearCount ?? 0));
export const washDue = (item: Garment) => washable(item) && !item.laundry && wearsSinceWash(item) >= wearsBeforeWash(item);

export const basketOf = (items: Garment[]) => items.filter(item => item.laundry);
/** Puts pieces in the basket, or takes them out clean. */
export function setLaundry(data: AppData, ids: string[], laundry: boolean): AppData {
  return { ...data, items: data.items.map(item => !ids.includes(item.id) || !!item.laundry === laundry ? item : { ...item, laundry, ...(laundry ? {} : { washedAt: item.wearCount ?? 0 }) }) };
}

export type Load = { name: string; note?: string; items: Garment[] };
/** The basket sorted the way it goes into the machine. */
export function loads(items: Garment[]): Load[] {
  const light: Garment[] = [], dark: Garment[] = [], bright: Garment[] = [], delicate: Garment[] = [];
  for (const item of items) {
    const { fabric, light: shade } = traits(item);
    (['yün', 'örgü', 'saten', 'kadife', 'deri', 'süet'].includes(fabric) ? delicate : shade >= 75 ? light : shade <= 45 || fabric === 'denim' ? dark : bright).push(item);
  }
  return [{ name: 'Beyazlar ve açıklar', items: light }, { name: 'Renkliler', items: bright }, { name: 'Koyular ve jeanler', items: dark }, { name: 'Narinler', note: 'Yıkamadan önce etiketine bak.', items: delicate }].filter(load => load.items.length);
}
/** How many clean pieces are left to dress with, for the kinds the basket has taken from. */
export function cleanLeft(items: Garment[]): { category: Category; count: number }[] {
  return WASHABLE.filter(category => items.some(item => item.laundry && item.category === category)).map(category => ({ category, count: items.filter(item => item.category === category && !item.laundry && !item.wanted).length }));
}
/** Says which part of an outfit waits in the basket; empty when it is ready to wear. */
export function washNote(outfit: Outfit, items: Garment[]): string {
  const dirty = items.filter(item => item.laundry && outfit.itemIds.includes(item.id));
  return !dirty.length ? '' : dirty.length === 1 ? `${dirty[0].name} kirli sepetinde` : `${dirty.length} parçası kirli sepetinde`;
}
