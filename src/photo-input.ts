import * as ImageManipulator from 'expo-image-manipulator';
import { onWhite } from './cutout';

const LARGEST = 1280;
/** Brings any picture to the size the wardrobe works with. Smaller ones are not blown up. */
export async function readImage(source: string, compress = .8): Promise<{ image: string; width: number; height: number }> {
  // Only these can have an empty ground.
  const uri = /^data:image\/(png|webp)|\.(png|webp)$/i.test(source) ? await onWhite(source).catch(() => source) : source;
  const first = await ImageManipulator.manipulateAsync(uri, []);
  const larger = Math.max(first.width, first.height);
  const resize = larger > LARGEST ? [{ resize: first.width >= first.height ? { width: LARGEST } : { height: LARGEST } }] : [];
  const result = await ImageManipulator.manipulateAsync(uri, resize, { compress, format: ImageManipulator.SaveFormat.JPEG, base64: true });
  if (!result.base64) throw new Error('Görsel okunamadı.');
  return { image: `data:image/jpeg;base64,${result.base64}`, width: result.width, height: result.height };
}
