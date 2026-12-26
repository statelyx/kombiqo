import type { Garment } from './domain';
import { onShelf } from './studio';

/** What was in the wardrobe, and what of it already hung on the rail, when this visit began. */
export type Before = { owned: Set<string>; hung: Set<string> };
export const lookAt = (items: Garment[]): Before => ({ owned: new Set(items.map(item => item.id)), hung: new Set(items.filter(onShelf).map(item => item.id)) });
/** Pieces that wear a "NEW" tag: added during this visit, or on the rail for the first time because their picture has just been made. */
export function newcomers(items: Garment[], before?: Before): ReadonlySet<string> {
  return new Set(before ? items.filter(item => !item.demo && (!before.owned.has(item.id) || (onShelf(item) && !before.hung.has(item.id)))).map(item => item.id) : []);
}
/** Coming back after this long is another visit, even when the phone kept the app open in the background. */
export const NEXT_VISIT = 3 * 3600e3;
