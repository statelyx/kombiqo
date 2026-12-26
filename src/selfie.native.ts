import { File } from 'expo-file-system';
/** The picker leaves a copy in the app's cache. It goes as soon as it is no longer on the screen. */
export function forgetSelfie(uri: string): void {
  try { const file = new File(uri); if (file.exists) file.delete(); } catch { /* The system clears the cache as well. */ }
}
