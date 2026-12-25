import * as Notifications from 'expo-notifications';

// Local notifications only: nothing is sent to a push service and no device token is requested.
export const REMINDER_HOURS = [19, 20, 21, 22];
export const remindersAvailable = true;
const ID = 'kombiqo-tomorrow';

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

const channel = () => Notifications.setNotificationChannelAsync(ID, { name: 'Akşam hatırlatması', importance: Notifications.AndroidImportance.DEFAULT });

export async function requestReminderPermission(): Promise<boolean> {
  // Android shows its prompt only after a channel exists; the call does nothing on iOS.
  await channel();
  return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: false } })).granted;
}

// Makes the phone's schedule match the saved choice, for example after restoring a backup.
export async function syncReminder(hour?: number): Promise<void> {
  if (hour === undefined || !(await Notifications.getPermissionsAsync()).granted) { await Notifications.cancelScheduledNotificationAsync(ID); return; }
  await channel();
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: 'Yarın ne giysem?', body: 'Dolabından yarına uyan bir kombin seçelim.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: ID },
  });
}

export function onReminderOpened(open: () => void): () => void {
  if (Notifications.getLastNotificationResponse()?.notification.request.identifier === ID) { Notifications.clearLastNotificationResponse(); open(); }
  const listener = Notifications.addNotificationResponseReceivedListener(response => { if (response.notification.request.identifier === ID) { Notifications.clearLastNotificationResponse(); open(); } });
  return () => listener.remove();
}
