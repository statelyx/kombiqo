import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
const n = vi.hoisted(() => ({ granted: true, scheduleNotificationAsync: vi.fn(), cancelScheduledNotificationAsync: vi.fn(), getAllScheduledNotificationsAsync: vi.fn(async () => [] as { identifier: string }[]) }));
vi.mock('expo-notifications', () => ({
  ...n, setNotificationHandler: () => {}, setNotificationChannelAsync: async () => {}, getPermissionsAsync: async () => ({ granted: n.granted }),
  AndroidImportance: { DEFAULT: 3, HIGH: 4 }, SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
}));
import { emptyHealth, saveMedicine, stamp } from '../src/health';
import { syncDoses, syncReminder } from '../src/reminders.native';
beforeEach(() => { vi.clearAllMocks(); n.granted = true; });
it('schedules one daily reminder under a fixed identifier', async () => {
  await syncReminder(21);
  expect(n.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ identifier: 'kombiqo-tomorrow', trigger: expect.objectContaining({ type: 'daily', hour: 21, minute: 0 }) }));
});
it('cancels it when switched off', async () => {
  await syncReminder(undefined);
  expect(n.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kombiqo-tomorrow');
  expect(n.scheduleNotificationAsync).not.toHaveBeenCalled();
});
const plan = saveMedicine(emptyHealth(), { id: 'd', name: 'D vitamini', kind: 'Vitamin', days: [0, 6], times: ['09:00'], remind: true }, stamp());
it('asks Apple for Monday and Sunday by its own numbers, with a sound', async () => {
  await syncDoses(plan);
  expect(n.scheduleNotificationAsync.mock.calls.map(([request]) => request.trigger.weekday)).toEqual([2, 1]);
  expect(n.scheduleNotificationAsync.mock.calls[0][0]).toMatchObject({ content: { title: 'D vitamini zamanı', sound: 'kombiqo_isilti.wav' }, trigger: { type: 'weekly', hour: 9, minute: 0 } });
});
it('removes doses that left the plan and never touches the evening reminder', async () => {
  n.getAllScheduledNotificationsAsync.mockResolvedValue([{ identifier: 'kombiqo-tomorrow' }, { identifier: 'kombiqo-doz-g-0800' }, { identifier: 'kombiqo-doz-h-0-0900' }]);
  await syncDoses(plan);
  expect(n.cancelScheduledNotificationAsync.mock.calls).toEqual([['kombiqo-doz-g-0800']]);
  n.granted = false; vi.clearAllMocks();
  await syncDoses(plan);
  expect(n.scheduleNotificationAsync).not.toHaveBeenCalled();
  expect(n.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
});
it('ships the melody it asks for, short enough for Apple', async () => {
  await syncDoses(plan);
  const file = `assets/sounds/${n.scheduleNotificationAsync.mock.calls[0][0].content.sound}`;
  expect(existsSync(file)).toBe(true);
  expect(readFileSync('app.config.ts', 'utf8')).toContain(`./${file}`);
  // Apple plays its own sound instead of one of 30 seconds or longer. 16 bits, one channel, 44,100 a second.
  expect((readFileSync(file).length - 44) / 88200).toBeLessThan(30);
});
