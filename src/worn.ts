import { useEffect, useState } from 'react';
import type { Garment } from './domain';
import type { Worn } from './dress';
import { artFor } from './drawing-for';
import { photoUri } from './photos';
import { starterFor } from './starters';
import { displayed } from './studio';
import { wornPhoto } from './worn-photo';
import { Cloth, WORN } from './worn-pictures';

/** What the phone found out about a picture of the person's own: ready to wear, or only its proportions. */
export type Prepared = { cloth: Cloth } | { ratio: number };
const known = new Map<string, Prepared>();
// The usual size of a garment in widths of the body, and how much of a picture on a hanger lies above the cloth.
const USUAL: Record<Garment['category'], { wide: number; ratio: number; hanger: number }> = {
  'Üstler': { wide: 1.95, ratio: .8, hanger: .14 }, 'Dış giyim': { wide: 1.95, ratio: .78, hanger: .13 }, Elbiseler: { wide: 1.7, ratio: .5, hanger: .1 }, Altlar: { wide: 1.22, ratio: .36, hanger: .155 },
  'Ayakkabılar': { wide: 1, ratio: 1.7, hanger: 0 }, 'Çantalar': { wide: 1, ratio: .9, hanger: 0 }, Aksesuarlar: { wide: 1, ratio: .9, hanger: 0 },
};
const photoOf = (item: Garment) => item.category === 'Ayakkabılar' && !item.studio && item.preferredAngle === 'second' && item.secondImage ? item.secondImage : item.image;

/** The picture a piece is worn in. `rough`: something better may still come. */
export function wornAs(piece: Garment): Worn & { rough?: string } {
  const item = displayed(piece), image = photoOf(item);
  if (image) {
    const found = known.get(image);
    if (found && 'cloth' in found) return { item: piece, cloth: found.cloth };
    const { wide, ratio, hanger } = USUAL[item.category];
    return { item: piece, cloth: { source: { uri: photoUri(image) }, wide, tall: wide / (found?.ratio ?? ratio), axis: .5, ...(item.studio && hanger ? { hanger } : {}) }, ...(found ? {} : { rough: image }) };
  }
  if (starterFor(item) !== undefined && WORN[item.art!]) return { item: piece, cloth: WORN[item.art!] };
  return { item: piece, cloth: WORN[artFor(item)], tint: item.color };
}
/** An outfit's pieces ready to be dressed. Pictures of the person's own are prepared on the way and take their place when done. */
export function useWorn(parts: Garment[]): Worn[] {
  const [, renew] = useState(0), worn = parts.map(wornAs), waiting = worn.flatMap(entry => entry.rough ?? []).join('\n');
  useEffect(() => {
    if (!waiting) return;
    let shown = true;
    const images = waiting.split('\n');
    void Promise.all(images.map(image => prepareWorn(parts.find(part => photoOf(displayed(part)) === image)!))).then(() => { if (shown) renew(value => value + 1); });
    return () => { shown = false; };
  }, [waiting]);
  return worn;
}
const working = new Map<string, Promise<void>>();
/** Prepares the picture of one piece ahead of its first outfit. */
export function prepareWorn(piece: Garment): Promise<void> {
  const image = photoOf(displayed(piece));
  if (!image || known.has(image)) return Promise.resolve();
  let work = working.get(image);
  if (!work) {
    work = wornPhoto(image, piece.category).then(found => { known.set(image, found ?? { ratio: USUAL[piece.category].ratio }); working.delete(image); });
    working.set(image, work);
  }
  return work;
}
