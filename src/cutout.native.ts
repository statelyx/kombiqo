import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { Category } from './domain';
import type { OutfitPiece, Part } from './cutout-domain';
import { photoUri } from './photos';
import { Asset } from 'expo-asset';
import { requestPress, showing, Similar } from './press-domain';
type CutoutModule = {
  isSupported(): boolean;
  removeBackground(image: string, pair: boolean, part: string | null): Promise<string>;
  onWhite?(image: string): Promise<string>;
  readOutfit?(image: string): Promise<OutfitPiece[]>;
  productPicture?(image: string, kind: string, hanger: string | null, clips: boolean, pose: number): Promise<string>;
  ironPicture?(image: string, kind: string, hanger: string | null, clips: boolean, pose: number): Promise<string>;
  coverLogos?(cutout: string): Promise<string>;
  prepareForPress?(cutout: string, kind: string): Promise<{ image: string; backdrop: string }>;
  finishPress?(pressed: string, cutout: string, kind: string, hanger: string | null, clips: boolean): Promise<{ image: string; strays: number }>;
};
const native = requireOptionalNativeModule<CutoutModule>('KombiqoCutout');
export const cutoutAvailable = Platform.OS === 'ios' && !!native?.isSupported();
export const pressAvailable = cutoutAvailable && !!native?.prepareForPress && !!native?.finishPress;
export const cutoutHint = Platform.OS === 'ios'
  ? 'Arka plan temizleme iOS 17 ve sonrasında çalışır. Fotoğrafını olduğu gibi ekleyebilirsin.'
  : 'Bu sürümde çevrimdışı temizleme iPhone için hazırlandı. Android fotoğraflarını orijinal hâliyle ekleyebilirsin.';
export async function removeBackground(image: string, pair = false, part?: Part): Promise<string> {
  if (!native || !cutoutAvailable) throw new Error(cutoutHint);
  return native.removeBackground(photoUri(image), pair, part ?? null);
}
/** The picture on a white ground, where it had none. */
export async function onWhite(image: string): Promise<string> { return native?.onWhite ? native.onWhite(image) : image; }
/** Everything the person in the photo wears. Empty when there is no person. */
export async function readOutfit(image: string): Promise<OutfitPiece[]> {
  return cutoutAvailable && native?.readOutfit ? native.readOutfit(photoUri(image)) : [];
}
const HANGERS = { wood: require('../assets/hangers/wood.png'), clips: require('../assets/hangers/clips.png') };
export type Pose = 0 | 1 | 2;
/** Our own hanger for clothes that were photographed without one. */
async function hangerFor(category: Category): Promise<{ hanger: string | null; clips: boolean }> {
  const clips = category === 'Altlar';
  return { hanger: showing(category) === 'hung' ? (await Asset.fromModule(clips ? HANGERS.clips : HANGERS.wood).downloadAsync()).localUri : null, clips };
}
/**
 * The product itself, cut out of a studio picture and hung on our hanger on the phone. Nothing is drawn, so nothing changes.
 * Undefined when the picture does not show the whole product alone. A picture from a shop is pressed and lit already, so it
 * may also come without a hanger. `pose` says how strict to be with it: 0 a plain ground and an upright garment, 1 also a
 * coloured ground or a slanted garment, which is set upright, 2 the product however it lies. Without `pose` it is the
 * person's own photo: clothes in it are creased and lit like a room, so only things that need no ironing are taken as they are.
 */
export async function productPicture(image: string, category: Category, pose?: Pose): Promise<string | undefined> {
  if (!pressAvailable || !native?.productPicture || (pose === undefined && showing(category) === 'hung')) return undefined;
  const { hanger, clips } = await hangerFor(category);
  return await native.productPicture(photoUri(image), showing(category), hanger, clips, pose ?? 0) || undefined;
}
/** The photographed garment itself with its folds ironed out on the phone, on our hanger. Undefined when somebody wears it or the photo does not suit. */
export async function ironPicture(image: string, category: Category): Promise<string | undefined> {
  if (!pressAvailable || !native?.ironPicture || showing(category) !== 'hung') return undefined;
  const { hanger, clips } = await hangerFor(category);
  for (const pose of [1, 2]) { const made = await native.ironPicture(photoUri(image), showing(category), hanger, clips, pose); if (made) return made; }
  return undefined;
}
/** The cutout with its lettering painted over, for a logo that the studio refuses. Undefined when there is none. */
export async function coverLogos(cutout: string): Promise<string | undefined> {
  return await native?.coverLogos?.(photoUri(cutout)) || undefined;
}
/** `strays`: how far the picture is from the photographed garment in colours and pattern. 0 is the same. */
export type Pressed = { image: string; strays: number };
/** Only the already cleaned garment is sent; the original photo never leaves the phone. */
export async function pressGarment(cutout: string, category: Category, worn = false, similar?: Similar, bare?: boolean): Promise<Pressed> {
  if (!native?.prepareForPress || !native.finishPress || !pressAvailable) throw new Error(cutoutHint);
  const source = photoUri(cutout);
  const prepared = await native.prepareForPress(source, showing(category)), { hanger, clips } = await hangerFor(category);
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 45000);
  try { return await native.finishPress(await requestPress({ ...prepared, category, worn, similar, bare: bare && showing(category) === 'hung' }, controller.signal), source, showing(category), hanger, clips); }
  finally { clearTimeout(deadline); }
}
