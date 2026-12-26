import { Evidence, fromEvidence, looksLike } from './analysis-domain';
import { productPicture } from './cutout';
import { Category } from './domain';
import { downloadPicture } from './link-view';
import { localEvidence } from './local-analysis';
import { largerPictures } from './order-read';
import type { Product } from './product-link';

/** The picture to use. `finished`: a studio shot of the product alone, ready for the wardrobe. `worn`: somebody wears it. */
export type Found = { image: string; finished?: string; evidence: Evidence; category?: Category; worn: boolean };
const LOOKED_AT = 12, AT_ONCE = 3;

/** Downloads a shop's picture in the largest size it offers. */
export async function bringPicture(address: string): Promise<string> {
  let problem: unknown;
  for (const url of largerPictures(address)) { try { return await downloadPicture(url); } catch (error) { problem = error; } }
  throw problem;
}
/** How well a photo without a studio shot suits: the garment must be large and clear in it. */
function clearness(category: Category | undefined, evidence: Evidence): number {
  const seen = fromEvidence(evidence).category, kinds = evidence.kinds ?? [];
  return (category ? looksLike(category, evidence) ? 1 : 0 : seen ? 1 : 0) + (category && seen === category ? .5 : 0) + (evidence.person ? 0 : .25) + Math.max(0, ...kinds.map(entry => entry.confidence)) * .5;
}
/**
 * Shops open with a picture of somebody wearing the product and show it alone further down. Looks through the pictures on
 * the phone and takes the first one that shows the product alone upright on a plain ground, then one on another ground
 * or at an angle: both are the product itself, only cut out. When it is always worn, the clearest photo comes back, for the studio to
 * draw it from.
 */
export async function findPicture(product: Pick<Product, 'images' | 'category'>, alive: () => boolean = () => true): Promise<Found> {
  const images = product.images.slice(0, LOOKED_AT), alone: (Found & { category: Category })[] = [];
  let best: (Found & { score: number }) | undefined, problem: unknown;
  for (let from = 0; from < images.length && alive(); from += AT_ONCE) {
    const loaded = await Promise.all(images.slice(from, from + AT_ONCE).map(address => bringPicture(address).catch(error => { problem = error; return undefined; })));
    for (const image of loaded) {
      if (!image || !alive()) continue;
      const evidence = await localEvidence(image).catch(() => ({} as Evidence)), category = product.category ?? fromEvidence(evidence).category, worn = !!evidence.person;
      if (!worn && category && looksLike(category, evidence)) {
        const finished = await productPicture(image, category, 0).catch(() => undefined), found = { image, finished, evidence, category, worn };
        if (finished) return found;
        alone.push(found);
      }
      const score = clearness(product.category, evidence);
      if (!best || score > best.score) best = { image, evidence, category, worn, score };
    }
  }
  for (const found of alone) {
    if (!alive()) break;
    const finished = await productPicture(found.image, found.category, 1).catch(() => undefined);
    if (finished) return { ...found, finished };
  }
  if (!best) throw problem ?? new Error('Görsel alınamadı.');
  const { score: _, ...found } = best;
  return found;
}
