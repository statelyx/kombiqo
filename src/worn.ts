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
// The usual proportions of what never hangs on a hanger. Its picture can be shown as it is.
const USUAL: Partial<Record<Garment['category'], number>> = { 'Ayakkabılar': 1.7, 'Çantalar': .9, Aksesuarlar: .9 };
const photoOf = (item: Garment) => item.category === 'Ayakkabılar' && !item.studio && item.preferredAngle === 'second' && item.secondImage ? item.secondImage : item.image;

/**
 * The picture a piece is worn in. `rough`: something better may still come. A picture that could not be made ready to wear
 * is not dressed badly: the plain drawing of its kind in its colour takes its place, as it does in the wardrobe.
 */
export function wornAs(piece: Garment): Worn & { rough?: string } {
  const item = displayed(piece), image = photoOf(item);
  if (image) {
    const found = known.get(image), usual = USUAL[item.category], rough = found ? {} : { rough: image };
    if (found && 'cloth' in found) return { item: piece, cloth: found.cloth };
    if (usual) return { item: piece, cloth: { source: { uri: photoUri(image) }, wide: 1, tall: 1 / (found?.ratio ?? usual), axis: .5 }, ...rough };
    return { item: piece, cloth: WORN[artFor(item)], tint: item.color, ...rough };
  }
  if (starterFor(item) !== undefined && WORN[item.art!]) return { item: piece, cloth: WORN[item.art!] };
  return { item: piece, cloth: WORN[artFor(item)], tint: item.color };
}
/** An outfit's pieces ready to be dressed. Pictures of the person's own are prepared on the way and take their place when done. */
export function useWorn(parts: Garment[]): { worn: Worn[]; /** Nothing better will come. */ ready: boolean } {
  const [, renew] = useState(0), worn = parts.map(wornAs), waiting = worn.flatMap(entry => entry.rough ?? []).join('\n');
  useEffect(() => {
    if (!waiting) return;
    let shown = true;
    const images = waiting.split('\n');
    void Promise.all(images.map(image => prepareWorn(parts.find(part => photoOf(displayed(part)) === image)!))).then(() => { if (shown) renew(value => value + 1); });
    return () => { shown = false; };
  }, [waiting]);
  return { worn, ready: !waiting };
}
const working = new Map<string, Promise<void>>();
/** Prepares the picture of one piece ahead of its first outfit. */
export function prepareWorn(piece: Garment): Promise<void> {
  const image = photoOf(displayed(piece));
  if (!image || known.has(image)) return Promise.resolve();
  let work = working.get(image);
  if (!work) {
    work = wornPhoto(image, piece.category).then(found => { known.set(image, found ?? { ratio: USUAL[piece.category] ?? 1 }); working.delete(image); });
    working.set(image, work);
  }
  return work;
}
