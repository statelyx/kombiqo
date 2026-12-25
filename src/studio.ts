import { localEvidence } from './local-analysis';
import { looksLike } from './analysis-domain';
import { partOf } from './cutout-domain';
import { pressGarment, removeBackground } from './cutout';
import { Garment } from './domain';

/** Only product pictures hang on the line or stand on a plinth: our own, or one made by the studio. */
export const onShelf = (item: Pick<Garment, 'image' | 'studio'>) => !item.image || !!item.studio;

/** Turns the photo of a piece into a product picture. Throws when the result is not good enough to show. */
export async function studioPicture(item: Garment): Promise<string> {
  const part = partOf(item.category);
  const cut = item.cutout && item.image && !item.studio ? item.image : await removeBackground(item.originalImage ?? item.image!, item.category === 'Ayakkabılar', part);
  const picture = await pressGarment(cut, item.category, item.worn);
  await checkPicture(picture, item);
  return picture;
}
/** The same network that names a new photo must recognise the finished picture as the same sort of thing. */
export async function checkPicture(picture: string, item: Pick<Garment, 'category'>): Promise<void> {
  const evidence = await localEvidence(picture).catch(() => ({}));
  if (!looksLike(item.category, evidence)) throw new Error('Stüdyo görseli yeterince iyi çıkmadı, bu yüzden kullanılmadı. Daha net bir fotoğrafla yeniden deneyebilirsin.');
}
