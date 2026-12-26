import * as Notifications from 'expo-notifications';
import { morningCalls } from './morning';
import { DoseReminder, Health, reminderPlan, stamp } from './health';

// Local notifications only: nothing is sent to a push service and no device token is requested.
export const REMINDER_HOURS = [19, 20, 21, 22];
export const remindersAvailable = true;
const ID = 'kombiqo-tomorrow', DOSE = 'kombiqo-doz-', DOSE_CHANNEL = 'kombiqo-doz-sesli', REPORT = 'kombiqo-karne';
// Our own short ding (scripts/generate-reminder-sound.py), put into the app by app.config.ts. Android ties a sound to its channel for good: a new sound needs a new channel id.
const DOSE_SOUND = 'kombiqo_ding.wav';
const MORNING = 'kombiqo-sabah';
const isMorning = (id: string) => id.startsWith(MORNING);
const isDose = (id: string) => id.startsWith(DOSE);

Notifications.setNotificationHandler({ handleNotification: async notification => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: ![ID, REPORT].includes(notification.request.identifier), shouldSetBadge: false }) });

const channel = () => Notifications.setNotificationChannelAsync(ID, { name: 'Akşam hatırlatması', importance: Notifications.AndroidImportance.DEFAULT });

export async function requestReminderPermission(): Promise<boolean> {
  // Android shows its prompt only after a channel exists; the call does nothing on iOS.
  await channel();
  return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } })).granted;
}

// Makes the phone's schedule match the saved choice, for example after restoring a backup.
export async function syncReminder(hour?: number): Promise<void> {
  if (hour === undefined || !(await Notifications.getPermissionsAsync()).granted) { await Notifications.cancelScheduledNotificationAsync(ID); return; }
  await channel();
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: 'Yarına hazır mısın?', body: 'Yarının havasına ve kombinine birlikte bakalım, sabah acele etme.', sound: false },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: ID },
  });
}

// Sunday evening, once a week and without a sound.
async function scheduleReport(on: boolean): Promise<void> {
  if (!on || !await remindersAllowed()) { await Notifications.cancelScheduledNotificationAsync(REPORT); return; }
  await Notifications.setNotificationChannelAsync(REPORT, { name: 'Haftalık karne', importance: Notifications.AndroidImportance.DEFAULT, sound: null });
  await Notifications.scheduleNotificationAsync({ identifier: REPORT, content: { title: 'Haftalık karnen hazır', body: 'Bu hafta neler giydin? Gel, birlikte bakalım.', sound: false }, trigger: { ...trigger({ day: 6, time: '20:00' }), channelId: REPORT } as Notifications.SchedulableNotificationTriggerInput });
}

// One weekly reminder for each day, so they go on without the app being opened and the words change from day to day.
async function scheduleMornings(time?: string, name?: string): Promise<void> {
  if (!time || !await remindersAllowed()) {
    for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) if (isMorning(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
    return;
  }
  await Notifications.setNotificationChannelAsync(MORNING, { name: 'Sabah kombini', importance: Notifications.AndroidImportance.DEFAULT });
  for (const { day, title, body } of morningCalls(name)) await Notifications.scheduleNotificationAsync({ identifier: `${MORNING}-${day}`, content: { title, body, sound: true }, trigger: { ...trigger({ day, time }), channelId: MORNING } as Notifications.SchedulableNotificationTriggerInput });
}

export const remindersAllowed = async () => (await Notifications.getPermissionsAsync()).granted;

// Weekly and daily reminders follow the phone's own clock, so dated ones do too.
function trigger(at: DoseReminder['at']): Notifications.SchedulableNotificationTriggerInput {
  const [hour, minute] = at.time.split(':').map(Number), type = Notifications.SchedulableTriggerInputTypes;
  if ('date' in at) return { type: type.DATE, date: new Date(`${at.date}T${at.time}:00`), channelId: DOSE_CHANNEL };
  // Apple counts the days of the week from Sunday, which is 1; the plan counts from Monday, which is 0.
  return at.day === undefined ? { type: type.DAILY, hour, minute, channelId: DOSE_CHANNEL } : { type: type.WEEKLY, weekday: (at.day + 1) % 7 + 1, hour, minute, channelId: DOSE_CHANNEL };
}
async function schedule(health?: Health): Promise<string | undefined> {
  const { reminders, until } = health && await remindersAllowed() ? reminderPlan(health, stamp()) : { reminders: [], until: undefined };
  const wanted = new Set(reminders.map(entry => DOSE + entry.id));
  for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) if (isDose(identifier) && !wanted.has(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
  if (reminders.length) await Notifications.setNotificationChannelAsync(DOSE_CHANNEL, { name: 'İlaç ve vitamin', importance: Notifications.AndroidImportance.HIGH, sound: DOSE_SOUND });
  // The same identifier replaces the older reminder.
  for (const { id, title, body, at } of reminders) await Notifications.scheduleNotificationAsync({ identifier: DOSE + id, content: { title, body, sound: DOSE_SOUND }, trigger: trigger(at) });
  return until;
}
let queue: Promise<unknown> = Promise.resolve();
// Changes made quickly after each other are applied in order.
function inOrder<V>(work: () => Promise<V>): Promise<V> { const run = queue.then(work); queue = run.catch(() => {}); return run; }
/** Switches the morning call on at a time, or off without one. */
export const syncMorning = (time?: string, name?: string) => inOrder(() => scheduleMornings(time, name));
/** Switches the weekly look back on or off. */
export const syncReport = (on: boolean) => inOrder(() => scheduleReport(on));
/** Makes the phone's schedule match the plan. Returns the last covered dose when not all of them fit. */
export function syncDoses(health?: Health): Promise<string | undefined> { return inOrder(() => schedule(health)); }

/** Nothing rings any more, and what has already been shown (it may name a medicine) leaves the lock screen. */
export async function forgetReminders(): Promise<void> {
  await Promise.all([syncReminder(), syncReport(false), syncMorning(), syncDoses()]);
  await Notifications.dismissAllNotificationsAsync();
}

export function onReminderOpened(open: (what: 'outfit' | 'morning' | 'dose' | 'report') => void): () => void {
  const handle = (id?: string) => { const what = !id ? undefined : id === ID ? 'outfit' : id === REPORT ? 'report' : isDose(id) ? 'dose' : isMorning(id) ? 'morning' : undefined; if (!what) return; Notifications.clearLastNotificationResponse(); open(what); };
  handle(Notifications.getLastNotificationResponse()?.notification.request.identifier);
  const listener = Notifications.addNotificationResponseReceivedListener(response => handle(response.notification.request.identifier));
  return () => listener.remove();
}
