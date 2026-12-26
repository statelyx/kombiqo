import type { AppData, Style } from './domain';
import { DEMO_ITEMS } from './domain';
import { MORNING_TIME } from './morning';
import { Wellness, currentWeight, fitTarget, logWeight } from './wellness';

export type Body = { height: number; kg: number };
export type Answers = { name: string; gender?: string; body?: Body; directions: string[]; city?: string; /** The weather of wherever the phone is. */ here?: boolean; /** Which reminders were wanted, once the phone allows them. */ calls?: Calls };
export type Calls = { morning: boolean; evening: boolean };
export type Start = 'add' | 'demo' | 'wellness';
export const NO_GENDER = 'Belirtmek istemiyorum';

/** Height and weight have one home: the Dengem records once there is a plan, the profile until then. */
export const bodyOf = (data: Pick<AppData, 'wellness' | 'profile'>): Body | undefined => data.wellness ? { height: data.wellness.height, kg: currentWeight(data.wellness) } : data.profile?.body;
export const sexOf = (gender?: string): Wellness['sex'] => gender === 'Kadın' || gender === 'Erkek' ? gender : NO_GENDER;

/** Changes height and weight wherever they are kept. Without a body the profile forgets it; a plan keeps its own. */
export function withBody(data: AppData, body: Body | undefined, today: string): AppData {
  if (!data.wellness) return data.profile ? { ...data, profile: { ...data.profile, body } } : data;
  if (!body) return data;
  const shaped = body.height === data.wellness.height ? data.wellness : fitTarget({ ...data.wellness, height: body.height });
  return { ...data, wellness: currentWeight(shaped) === body.kg ? shaped : logWeight(shaped, today, body.kg) };
}
/** Saving or deleting the Dengem records: what the profile knew of the body goes with them. */
export function withWellness(data: AppData, wellness: Wellness | undefined): AppData {
  if (!wellness && !data.wellness) return data;
  return { ...data, wellness, profile: data.profile && { ...data.profile, body: undefined } };
}

/** What the welcome questions change. Everything that was not asked stays as it was. */
export function applyAnswers(data: AppData, { name, gender, body, directions, city, here, calls }: Answers, today: string, start?: Start): AppData {
  const before = data.profile, chosen = gender ?? before?.gender ?? NO_GENDER, changed = chosen !== before?.gender;
  const collections = !changed && before?.collections?.length ? before.collections : chosen === 'Kadın' || chosen === 'Erkek' ? [chosen] : before?.collections ?? [];
  const styles: Style[] = !before && data.design ? [data.design] : data.preferences.styles;
  const next: AppData = {
    ...data, profile: { brands: [], ...before, name, gender: chosen, collections },
    preferences: { ...data.preferences, directions, styles }, weatherCity: city ?? data.weatherCity, weatherHere: here ?? (city === undefined || city === data.weatherCity ? data.weatherHere : undefined),
    wellness: data.wellness && before && changed ? { ...data.wellness, sex: sexOf(chosen) } : data.wellness,
    ...(calls ? { morning: calls.morning ? data.morning || MORNING_TIME : '', reminderHour: calls.evening ? data.reminderHour ?? 21 : undefined } : {}),
    ...(start === 'demo' ? { items: [...DEMO_ITEMS], onboarded: true } : {}),
  };
  return body ? withBody(next, body, today) : next;
}
