import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { Category } from './domain';
import type { Part } from './cutout-domain';
import { photoUri } from './photos';
import { requestPress } from './press-domain';
type CutoutModule = {
  isSupported(): boolean;
  removeBackground(image: string, pair: boolean, part: string | null): Promise<string>;
  prepareForPress?(cutout: string): Promise<{ image: string; backdrop: string }>;
  finishPress?(pressed: string, cutout: string): Promise<string>;
};
const native = requireOptionalNativeModule<CutoutModule>('KombiqoCutout');
export const cutoutAvailable = Platform.OS === 'ios' && !!native?.isSupported();
export const pressAvailable = cutoutAvailable && !!native?.prepareForPress && !!native?.finishPress;
export const cutoutHint = Platform.OS === 'ios'
  ? 'Temizleme için iOS 17+ ve Kombiqo TestFlight sürümü gerekir. Expo Go desteklemez.'
  : 'Bu sürümde çevrimdışı temizleme iPhone için hazırlandı. Android fotoğraflarını orijinal hâliyle ekleyebilirsin.';
export async function removeBackground(image: string, pair = false, part?: Part): Promise<string> {
  if (!native || !cutoutAvailable) throw new Error(cutoutHint);
  return native.removeBackground(photoUri(image), pair, part ?? null);
}
/** Only the already cleaned garment is sent; the original photo never leaves the phone. */
export async function pressGarment(cutout: string, category: Category): Promise<string> {
  if (!native?.prepareForPress || !native.finishPress || !pressAvailable) throw new Error(cutoutHint);
  const source = photoUri(cutout);
  const prepared = await native.prepareForPress(source);
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 45000);
  try { return await native.finishPress(await requestPress(prepared.image, prepared.backdrop, category, controller.signal), source); }
  finally { clearTimeout(deadline); }
}
