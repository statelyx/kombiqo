import { addDays } from './day-date';
import { DailyOutfit, DayWeather, dailyLooks, dailyOutfits } from './daily';
import { DayPlan, Forecast, plansOn, settledOutfit, turkeyDate } from './day-planner';
import type { AppData, Garment, Outfit } from './domain';
import { Dose, dosesOn } from './health';
import { Hour, hoursFrom } from './hours';
import { PlannedMeal, Workout, dayMenu, guided, workoutOn } from './wellness';

const hourIn = (now: Date) => new Date(now.getTime() + 10800000).getUTCHours();
/** From dinner until the small hours the next morning is what matters. */
export const isEvening = (now = new Date()) => { const hour = hourIn(now); return hour >= 18 || hour < 4; };
/** The morning to get ready for. After midnight that is the day that has just begun. */
export const nextMorning = (now = new Date()) => { const today = turkeyDate(now); return hourIn(now) < 4 ? today : addDays(today, 1); };

export type Tomorrow = {
  date: string; weather?: DayWeather; /** What the outfit was chosen for. */ chosenFor?: DayWeather; hours: Hour[];
  outfit?: Outfit; /** The plan that holds the outfit, when the person already chose one. */ planId?: string;
  meals: PlannedMeal[]; workout?: Workout; doses: Dose[]; plans: DayPlan[];
};
/** Everything about the next morning, each part from the place where it is kept. */
export function tomorrowOf(data: AppData, now: Date, forecast?: Forecast): Tomorrow {
  const date = nextMorning(now), index = date === turkeyDate(now) ? 0 : 1, w = data.wellness && guided(data.wellness) ? data.wellness : undefined;
  const look = dailyLooks(data, now, forecast, index + 1)[index], day: DailyOutfit | undefined = dailyOutfits(data, now, forecast, index + 1).find(entry => entry.date.getTime() === look.date.getTime());
  const settled = settledOutfit(data, date, now), workout = w && workoutOn(w, date);
  return {
    date, weather: look.weather, chosenFor: day?.chosenFor, hours: hoursFrom(forecast, now.getTime(), 48).filter(hour => hour.date === date && hour.hour >= 6),
    outfit: settled ?? day?.outfit, planId: settled && plansOn(data, date).find(plan => plan.outfit === settled)?.id,
    meals: w ? dayMenu(w, date) : [], workout: workout?.rest ? undefined : workout, doses: data.health ? dosesOn(data.health, date) : [], plans: plansOn(data, date).filter(plan => plan.id !== `gun-${date}`),
  };
}
/** What still has to be done tonight for the chosen clothes and the weather. */
export function reminders(items: Garment[], weather?: DayWeather): { icon: 'water-outline' | 'umbrella-outline' | 'rainy-outline'; title: string; detail: string }[] {
  const dirty = items.filter(item => item.laundry), wet = weather?.rain ? items.filter(item => item.category === 'Ayakkabılar' && item.rainReady === false) : [];
  return [
    ...(dirty.length ? [{ icon: 'water-outline' as const, title: `${dirty.map(item => item.name).join(', ')} kirli sepetinde`, detail: 'Bu gece yıka veya kombini değiştir.' }] : []),
    ...(weather?.rain ? [{ icon: 'umbrella-outline' as const, title: 'Şemsiyeni kapının yanına koy', detail: 'Yarın yağış bekleniyor.' }] : []),
    ...(wet.length ? [{ icon: 'rainy-outline' as const, title: `${wet[0].name} yağmurda ıslanır`, detail: 'Daha dayanıklı bir ayakkabı düşünebilirsin.' }] : []),
  ];
}
