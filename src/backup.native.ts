import { Directory, File, FileMode, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { PickedBackup } from './backup';
import { backupHeader, parsePhotoLine, photoCount, photosOf, readLines, replacePhotos } from './backup-format';
import { AppData, parseBackup } from './domain';
import { PHOTO_PREFIX, keepPhoto, persistPhoto, photoExists, photoUri, removePhoto } from './photos.native';

// Native: a backup file carries the photos too, and leaves the app through the system share sheet.

export const backupFilesAvailable = true;

const breathe = () => new Promise<void>(resolve => setTimeout(resolve, 0));

export async function shareBackupFile(data: AppData, stamp: string): Promise<{ missing: number }> {
  if (!await Sharing.isAvailableAsync()) throw new Error('Paylaşım bu cihazda kullanılamıyor.');
  const folder = new Directory(Paths.cache, 'kombiqo-yedekler');
  if (folder.exists) folder.delete();
  folder.create({ idempotent: true, intermediates: true });
  const file = new File(folder, `kombiqo-yedek-${stamp}.json`);
  file.create({ overwrite: true });
  const stored = photosOf(data).filter(image => image.startsWith(PHOTO_PREFIX));
  const present = stored.filter(photoExists);
  file.write(`${backupHeader(data, present.length)}\n`);
  for (const image of present) {
    const base64 = await new File(photoUri(image)).base64();
    file.write(`${image.slice(PHOTO_PREFIX.length)}\t${base64}\n`, { append: true });
  }
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Yedeğini kaydet' });
  return { missing: stored.length - present.length };
}

export async function pickBackup(): Promise<PickedBackup | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json'] });
  if (picked.canceled) return null;
  const file = picked.result;
  const handle = file.open(FileMode.ReadOnly);
  let header = '';
  try { header = readLines(length => handle.readBytes(length)).next().value ?? ''; } finally { handle.close(); }
  let photos = 0;
  // Backups made before photos were included are indented JSON, so their first line is not a record.
  try { photos = photoCount(header); } catch { header = await file.text(); }
  const data = parseBackup(header);
  return { data, restore: () => restoreWithPhotos(file, data, photos) };
}

async function restoreWithPhotos(file: File, data: AppData, photos: number) {
  const written = new Map<string, string>();
  const handle = file.open(FileMode.ReadOnly);
  try {
    if (photos) {
      const lines = readLines(length => handle.readBytes(length));
      lines.next();
      for (const line of lines) {
        const photo = parsePhotoLine(line);
        written.set(PHOTO_PREFIX + photo.name, persistPhoto(`data:image/${photo.type};base64,${photo.base64}`)!);
        await breathe();
      }
      if (written.size !== photos) throw new Error('Yedek dosyası eksik görünüyor. Gardırobun değiştirilmedi.');
    }
    return replacePhotos(data, image => written.get(image) ?? keepPhoto(image));
  } catch (error) {
    for (const image of written.values()) { try { removePhoto(image); } catch { /* An orphan does not affect the wardrobe. */ } }
    throw error;
  } finally { handle.close(); }
}

// The second folder was used by versions before 1.0.
export function clearBackupFiles(): void {
  for (const parent of [Paths.cache, Paths.document]) {
    const folder = new Directory(parent, 'kombiqo-yedekler');
    if (folder.exists) folder.delete();
  }
}
