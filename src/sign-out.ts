import { clearBackupFiles } from './backup';
import { emptyData } from './domain';
import { forgetPlaces } from './location';
import { removeAllPhotos } from './photos';
import { forgetReminders } from './reminders';
import { forgetSmallPhotos } from './small-photo';
import { clearLeftovers, saveData } from './storage';
import { forgetWeather } from './weather-client';
import { syncWidget } from './widget';
import { forgetWornPhotos } from './worn-photo';

/**
 * Makes the phone forget the person, as on the day the app was installed. There is no account, so nothing of theirs is left anywhere else.
 * Only the first step may stop it: when the record itself cannot be emptied, everything stays and the person is told. The answer says whether all the rest went too.
 */
export async function forgetEverything(): Promise<boolean> {
  const empty = emptyData();
  await saveData(empty);
  let clean = true;
  // One part that fails must not keep the others.
  for (const step of [clearLeftovers, forgetPlaces, forgetWeather, forgetReminders, () => syncWidget(empty), removeAllPhotos, forgetSmallPhotos, forgetWornPhotos, clearBackupFiles]) {
    try { await step(); } catch { clean = false; }
  }
  return clean;
}
