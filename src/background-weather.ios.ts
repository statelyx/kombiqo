import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { lastHere, loadPlaces, placeNamed } from './location';
import { peekData } from './storage';
import { fetchWeather } from './weather-client';
import { syncWidget } from './widget';

const TASK = 'kombiqo-weather';
// iOS decides when this runs, mostly at night. It fetches the weather for the city, or for the place the phone was at when the app was
// last open: the location is never looked up here.
TaskManager.defineTask(TASK, async () => {
  try {
    const [data] = await Promise.all([peekData(), loadPlaces()]), place = data.weatherHere ? lastHere() : placeNamed(data.weatherCity);
    if (place) await syncWidget(data, await fetchWeather(place));
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch { return BackgroundTask.BackgroundTaskResult.Failed; }
});
/** Asks iOS to renew the weather and the widget now and then while the app is closed. */
export async function keepWeatherFresh(): Promise<void> {
  try { if (await BackgroundTask.getStatusAsync() === BackgroundTask.BackgroundTaskStatus.Available) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 120 }); } catch { /* The app renews the weather when it opens. */ }
}
