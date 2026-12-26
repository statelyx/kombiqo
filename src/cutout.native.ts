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
  readOutfit?(image: string): Promise<OutfitPiece[]>;
  productPicture?(image: string, kind: string, hanger: string | null, clips: boolean): Promise<string>;
  prepareForPress?(cutout: string, kind: string): Promise<{ image: string; backdrop: string }>;
  finishPress?(pressed: string, cutout: string, kind: string): Promise<string>;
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
/** Everything the person in the photo wears. Empty when there is no person. */
export async function readOutfit(image: string): Promise<OutfitPiece[]> {
  return cutoutAvailable && native?.readOutfit ? native.readOutfit(photoUri(image)) : [];
}
const HANGERS = { wood: require('../assets/hangers/wood.png'), clips: require('../assets/hangers/clips.png') };
/**
 * A shop's studio picture, cut out and ready for the wardrobe as it is. Undefined when it has to be drawn. Clothes photographed
 * without a hanger are put on ours on the phone, but only when the picture comes from a shop: `fromShop`.
 */
export async function productPicture(image: string, category: Category, fromShop = false): Promise<string | undefined> {
  if (!pressAvailable || !native?.productPicture) return undefined;
  const clips = category === 'Altlar', view = showing(category);
  const hanger = fromShop && view === 'hung' ? (await Asset.fromModule(clips ? HANGERS.clips : HANGERS.wood).downloadAsync()).localUri : null;
  return await native.productPicture(photoUri(image), view, hanger, clips) || undefined;
}
/** Only the already cleaned garment is sent; the original photo never leaves the phone. */
export async function pressGarment(cutout: string, category: Category, worn = false, similar?: Similar): Promise<string> {
  if (!native?.prepareForPress || !native.finishPress || !pressAvailable) throw new Error(cutoutHint);
  const source = photoUri(cutout);
  const prepared = await native.prepareForPress(source, showing(category));
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 45000);
  try { return await native.finishPress(await requestPress({ ...prepared, category, worn, similar }, controller.signal), source, showing(category)); }
  finally { clearTimeout(deadline); }
}
