import { requireOptionalNativeModule } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'react-native';
import type { Category } from './domain';
import { PHOTO_PREFIX, photoUri } from './photos';
import type { Prepared } from './worn';
import type { Cloth } from './worn-pictures';

type Part = { image: string; wide: number; tall: number; axis: number; edge: number; line: number[]; hem: number; sleeves: number };
type Native = { wornPicture?: (picture: string, part: 'top' | 'jacket' | 'legs') => Promise<{ front?: Part; back?: Part }> };
const native = requireOptionalNativeModule<Native>('KombiqoCutout');
const PARTS: Partial<Record<Category, 'top' | 'jacket' | 'legs'>> = { 'Üstler': 'top', Elbiseler: 'top', 'Dış giyim': 'jacket', Altlar: 'legs' };
// A new way of preparing them gets a new folder.
const folder = () => new Directory(Paths.cache, 'kombiqo-worn-3');
const kept = (cloth: Omit<Cloth, 'source'>, file: File): Cloth => ({ ...cloth, source: { uri: file.uri } });
let line: Promise<unknown> = Promise.resolve();

/** Takes the hanger off the person's own picture and opens the front of a jacket, once, in the background. Kept until the phone needs the space. */
export function wornPhoto(image: string, category: Category): Promise<Prepared | undefined> {
  const made = line.then(() => prepare(image, category)).catch(() => undefined);
  line = made;
  return made;
}
async function prepare(image: string, category: Category): Promise<Prepared | undefined> {
  const part = PARTS[category], uri = photoUri(image);
  if (part && native?.wornPicture && image.startsWith(PHOTO_PREFIX)) {
    const name = image.slice(PHOTO_PREFIX.length).replace(/\.\w+$/, ''), place = folder(), about = new File(place, `${name}.json`), files = { front: new File(place, `${name}.png`), back: new File(place, `${name}-back.png`) };
    if (about.exists) {
      const { front, back } = JSON.parse(await about.text()) as { front?: Omit<Cloth, 'source'>; back?: Omit<Cloth, 'source'> };
      if (front && files.front.exists && (!back || files.back.exists)) return { cloth: { ...kept(front, files.front), ...(back ? { back: kept(back, files.back) } : {}) } };
    }
    const { front, back } = await native.wornPicture(uri, part);
    if (front) {
      place.create({ idempotent: true, intermediates: true });
      const save = ({ image: data, ...sizes }: Part, file: File) => { if (file.exists) file.delete(); file.create(); file.write(data.slice(data.indexOf(',') + 1), { encoding: 'base64' }); return sizes; };
      const sizes = { front: save(front, files.front), back: back && save(back, files.back) };
      if (about.exists) about.delete();
      about.create(); about.write(JSON.stringify(sizes));
      return { cloth: { ...kept(sizes.front, files.front), ...(sizes.back ? { back: kept(sizes.back, files.back) } : {}) } };
    }
  }
  const { width, height } = await Image.getSize(uri);
  return height ? { ratio: width / height } : undefined;
}
export function forgetWornPhotos(): void { const place = folder(); if (place.exists) place.delete(); }
