import { localEvidence } from './local-analysis';
import { looksLike } from './analysis-domain';
import { partOf } from './cutout-domain';
import { coverLogos, ironPicture, pressAvailable, Pressed, pressGarment, productPicture, removeBackground } from './cutout';
import { Garment } from './domain';
import { PressError } from './press-domain';

/** A finished product picture: our own, or one made by the studio. */
export const onShelf = (item: Pick<Garment, 'image' | 'studio'>) => !item.image || !!item.studio;
/** A piece as the wardrobe shows it. `waits` says why its picture is not there yet. */
export type Shown = Garment & { waits?: string };
/**
 * Every piece has its place from the moment it is added, but a photo that is not finished never hangs among the product
 * pictures. Until its picture is ready, a plain drawing of its kind in its own colour keeps the place.
 */
export const shownAs = (item: Garment, allowed = true): Shown => onShelf(item) ? item : { ...item, image: undefined, secondImage: undefined, art: undefined, brush: undefined, waits: (item.studioTries ?? 0) >= TRIES ? 'net görsel ister' : allowed ? 'görseli sırada' : 'iznini bekliyor' };
/** How a piece appears anywhere in the app. A phone that cannot make product pictures goes on showing the person's photo. */
export const displayed = (item: Garment, allowed?: boolean): Shown => pressAvailable ? shownAs(item, allowed) : item;

export type StudioPicture = { image: string; similar: boolean };
type Piece = Pick<Garment, 'category' | 'subtype' | 'colorName' | 'worn'> & { /** The shop's photo of the product alone, where there is one. */ photo?: string };

// How far a drawn picture may be from the garment before another try is worth a free picture, and before it is not the same garment.
// `SAME` is for a piece that already has its own picture: there a drawing must be hard to tell from it.
const CLOSE = .08, SAME = .1, OTHER = .3;
/**
 * Draws a product picture of that very item. The studio draws a little differently every time: it may turn a jacket round or
 * add a panel. So each picture is compared with the garment, a poor one gets a second try, and the closest is kept. When the
 * service refuses the item for its logo, the same garment is drawn without the lettering. When all of that fails, a shop's
 * photo is used however the product lies in it. A lookalike of its kind, colour and fabric is the very last way. Throws when
 * nothing is good enough to show.
 */
export async function pressPiece(cut: string, piece: Piece): Promise<StudioPicture> {
  let best: (Pressed & { similar: boolean }) | undefined, source = cut, covered = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // A garment nobody wears is whole already: ironing it changes less than drawing it anew on a hanger.
      const made = await (piece.worn || covered || attempt ? pressGarment(source, piece.category, piece.worn) : pressGarment(source, piece.category, false, undefined, true));
      await checkPicture(made.image, piece);
      if (!best || made.strays < best.strays) best = { ...made, similar: covered };
      if (best.strays <= CLOSE) break;
    } catch (error) {
      // Without a connection or free pictures left, another attempt would fail the same way.
      if (error instanceof PressError && !error.refused) { if (best && best.strays < OTHER) break; throw error; }
      if (error instanceof PressError) {
        const plain = covered ? undefined : await coverLogos(cut).catch(() => undefined);
        if (!plain) break;
        source = plain; covered = true; attempt = -1;
      }
    }
  }
  if (best && best.strays < OTHER) return { image: best.image, similar: best.similar };
  const real = piece.photo && await productPicture(piece.photo, piece.category, 2).catch(() => undefined);
  if (real) return { image: real, similar: false };
  const { image } = await pressGarment(cut, piece.category, piece.worn, { subtype: piece.subtype, colorName: piece.colorName });
  await checkPicture(image, piece);
  return { image, similar: true };
}
/**
 * Irons a piece where it is: only light and shadow of the folds are taken out of its own photo, so weave, letters and colour
 * are the product's own. Costs nothing and sends nothing. Undefined when somebody wears it or the photo does not suit.
 */
export async function ironedHere(source: string, piece: Piece): Promise<string | undefined> {
  return piece.worn ? undefined : ironPicture(source, piece.category).catch(() => undefined);
}
/**
 * Irons a badly creased piece in the studio. The picture is drawn anew from the photo, so it has to pass for the very same garment:
 * nothing is covered and no lookalike is ever taken. Throws when neither of two attempts comes close enough.
 */
export async function ironed(source: string, piece: Piece): Promise<string> {
  const cut = await removeBackground(source, piece.category === 'Ayakkabılar', partOf(piece.category));
  let best: Pressed | undefined, last: unknown;
  for (let attempt = 0; attempt < 2 && !(best && best.strays <= CLOSE); attempt++) {
    try {
      const made = await (piece.worn ? pressGarment(cut, piece.category, true) : pressGarment(cut, piece.category, false, undefined, true));
      await checkPicture(made.image, piece);
      if (!best || made.strays < best.strays) best = made;
    } catch (error) { last = error; if (error instanceof PressError) break; }
  }
  if (best && best.strays < SAME) return best.image;
  if (last instanceof PressError && !last.refused) throw last;
  throw new Error('Ürün aynı kalacak şekilde ütülenemedi. Görselini değiştirmedim.');
}
export async function studioPicture(item: Garment): Promise<StudioPicture> {
  const source = item.originalImage ?? item.image!;
  const shop = item.worn ? undefined : await productPicture(source, item.category, item.shop ? 1 : undefined).catch(() => undefined);
  if (shop) return { image: shop, similar: false };
  const cut = item.cutout && item.image && !item.studio ? item.image : await removeBackground(source, item.category === 'Ayakkabılar', partOf(item.category));
  return pressPiece(cut, { ...item, photo: item.shop && !item.worn ? source : undefined });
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
