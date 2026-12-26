import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppData, readStored } from './domain';
import { photosOf } from './backup-format';
import { removePhoto } from './photos';
const KEY = 'kombiqo:wardrobe:v1';
// A record written by a newer app version is preserved here instead of being overwritten.
const PRESERVED_KEY = 'kombiqo:wardrobe:preserved';
let savedPhotos = new Set<string>();
let loadNotice = '';
export function takeLoadNotice() {
  const notice = loadNotice;
  loadNotice = '';
  return notice;
}
export async function loadData(): Promise<AppData> {
  const read = readStored(await AsyncStorage.getItem(KEY));
  if (read.preserved) {
    // Keep the newer record for that version rather than discarding it.
    try { await AsyncStorage.setItem(PRESERVED_KEY, read.preserved); } catch { /* the original record stayed untouched */ }
  }
  loadNotice = read.notice ?? '';
  savedPhotos = new Set(photosOf(read.data));
  return read.data;
}
/** The record as it is, for work behind the app's back: nothing is kept in mind or repaired. */
export const peekData = async (): Promise<AppData> => readStored(await AsyncStorage.getItem(KEY)).data;
let pending = Promise.resolve();
export function saveData(data: AppData) {
  const write = pending.catch(() => {}).then(async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
    const currentPhotos = new Set(photosOf(data));
    for (const image of savedPhotos) {
      // Delete old files only after the new wardrobe has been saved successfully.
      if (!currentPhotos.has(image)) { try { removePhoto(image); } catch { /* An orphan is preferable to losing a saved image. */ } }
    }
    savedPhotos = currentPhotos;
  });
  pending = write;
  return write;
}
// Everything except the wardrobe record itself: cached forecasts and records kept from newer versions.
export async function clearLeftovers() {
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith('kombiqo') && key !== KEY);
  await AsyncStorage.multiRemove(keys);
}
