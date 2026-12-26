import { Image } from 'react-native';
import type { Category } from './domain';
import type { Prepared } from './worn';

/** A browser only measures the picture; taking the hanger off and opening a jacket is the phone's work. */
export async function wornPhoto(image: string, _category: Category): Promise<Prepared | undefined> {
  try { const { width, height } = await Image.getSize(image); return height ? { ratio: width / height } : undefined; } catch { return undefined; }
}
export function forgetWornPhotos(): void {}
