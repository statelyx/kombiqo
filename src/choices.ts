import type { DayWeather } from './daily';
import { dailyOccasion } from './daily';
import type { AppData, Outfit } from './domain';
import { dayOutfits } from './day-planner';

/** The outfits a day can choose from: the suggestion first, then others that suit the same weather. */
export function choicesFor(data: AppData, date: string, first?: Outfit, weather?: DayWeather): Outfit[] {
  const others = dayOutfits(data, { id: 'choice', title: '', date, time: '09:00', endTime: '20:00', city: data.weatherCity ?? '', venue: '', outdoors: true, occasion: dailyOccasion(data), weather: weather && { temperature: weather.low, rain: weather.rain, wind: weather.wind, source: 'manual' } });
  return [...(first ? [first] : []), ...others].filter((outfit, index, all) => all.findIndex(other => other.itemIds.slice().sort().join() === outfit.itemIds.slice().sort().join()) === index);
}
