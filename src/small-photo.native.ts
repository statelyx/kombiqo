import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { PHOTO_PREFIX, photoUri } from './photos';

const small = () => new Directory(Paths.cache, 'kombiqo-small');
/** A small copy of a photo, made once by the phone in the background and kept until it needs the space. */
export async function smallPhoto(image: string): Promise<string | undefined> {
  if (!image.startsWith(PHOTO_PREFIX)) return undefined;
  try {
    const folder = small(), copy = new File(folder, `${image.slice(PHOTO_PREFIX.length).replace(/\.\w+$/, '')}.png`);
    if (copy.exists) return copy.uri;
    folder.create({ idempotent: true, intermediates: true });
    const context = ImageManipulator.manipulate(photoUri(image)); context.resize({ width: 360 });
    const made = await (await context.renderAsync()).saveAsync({ format: SaveFormat.PNG });
    try { new File(made.uri).move(copy); return copy.uri; } catch { return made.uri; }
  } catch { return undefined; }
}
export function forgetSmallPhotos(): void { const folder = small(); if (folder.exists) folder.delete(); }
