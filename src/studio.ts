import { localEvidence } from './local-analysis';
import { looksLike } from './analysis-domain';
import { partOf } from './cutout-domain';
import { pressGarment, productPicture, removeBackground } from './cutout';
import { Garment } from './domain';
import { PressError } from './press-domain';

/** Only product pictures hang on the line or stand on a plinth: our own, or one made by the studio. */
export const onShelf = (item: Pick<Garment, 'image' | 'studio'>) => !item.image || !!item.studio;

export type StudioPicture = { image: string; similar: boolean };
type Piece = Pick<Garment, 'category' | 'subtype' | 'colorName' | 'worn'>;

/**
 * Turns a cutout into a product picture of that very item. When that does not come out well, tries one that shares its
 * kind, colour and fabric. Throws when neither is good enough to show.
 */
export async function pressPiece(cut: string, piece: Piece): Promise<StudioPicture> {
  try {
    const image = await pressGarment(cut, piece.category, piece.worn);
    await checkPicture(image, piece);
    return { image, similar: false };
  } catch (error) {
    // Without a connection or free pictures left, a second attempt would fail the same way.
    if (error instanceof PressError && !error.refused) throw error;
  }
  const image = await pressGarment(cut, piece.category, piece.worn, { subtype: piece.subtype, colorName: piece.colorName });
  await checkPicture(image, piece);
  return { image, similar: true };
}
export async function studioPicture(item: Garment): Promise<StudioPicture> {
  const source = item.originalImage ?? item.image!;
  const shop = item.worn ? undefined : await productPicture(source, item.category).catch(() => undefined);
  if (shop) return { image: shop, similar: false };
  const cut = item.cutout && item.image && !item.studio ? item.image : await removeBackground(source, item.category === 'Ayakkabılar', partOf(item.category));
  return pressPiece(cut, item);
}
/** Free pictures are renewed at midnight UTC, so days are counted there. */
export const studioDay = (now = new Date()) => now.toISOString().slice(0, 10);
const TRIES = 2;
/** Pieces the app may prepare by itself today, and those whose photo needs the person's help. */
export const waiting = (items: Garment[], day: string) => items.filter(item => !onShelf(item) && (item.studioTries ?? 0) < TRIES && item.studioTried !== day);
export const stuck = (items: Garment[]) => items.filter(item => !onShelf(item) && (item.studioTries ?? 0) >= TRIES);
/** The same network that names a new photo must recognise the finished picture as the same sort of thing. */
async function checkPicture(picture: string, piece: Pick<Garment, 'category'>): Promise<void> {
  const evidence = await localEvidence(picture).catch(() => ({}));
  if (!looksLike(piece.category, evidence)) throw new Error('Stüdyo görseli yeterince iyi çıkmadı, bu yüzden kullanılmadı. Daha net bir fotoğrafla yeniden deneyebilirsin.');
}
