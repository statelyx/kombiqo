import { beforeEach, expect, it, vi } from 'vitest';
const n = vi.hoisted(() => ({ granted: true, scheduleNotificationAsync: vi.fn(), cancelScheduledNotificationAsync: vi.fn() }));
vi.mock('expo-notifications', () => ({
  ...n, setNotificationHandler: () => {}, setNotificationChannelAsync: async () => {}, getPermissionsAsync: async () => ({ granted: n.granted }),
  AndroidImportance: { DEFAULT: 3 }, SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));
import { syncReminder } from '../src/reminders.native';
beforeEach(() => { vi.clearAllMocks(); });
it('schedules one daily reminder under a fixed identifier', async () => {
  await syncReminder(21);
  expect(n.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ identifier: 'kombiqo-tomorrow', trigger: expect.objectContaining({ type: 'daily', hour: 21, minute: 0 }) }));
});
it('cancels it when switched off', async () => {
  await syncReminder(undefined);
  expect(n.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kombiqo-tomorrow');
  expect(n.scheduleNotificationAsync).not.toHaveBeenCalled();
});
