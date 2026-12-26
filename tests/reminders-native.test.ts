import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
const n = vi.hoisted(() => ({ granted: true, scheduleNotificationAsync: vi.fn(), cancelScheduledNotificationAsync: vi.fn(), dismissAllNotificationsAsync: vi.fn(), getAllScheduledNotificationsAsync: vi.fn(async () => [] as { identifier: string }[]) }));
vi.mock('expo-notifications', () => ({
  ...n, setNotificationHandler: () => {}, setNotificationChannelAsync: async () => {}, getPermissionsAsync: async () => ({ granted: n.granted }),
  AndroidImportance: { DEFAULT: 3, HIGH: 4 }, SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date' },
}));
import { emptyHealth, saveMedicine, stamp } from '../src/health';
import { morningCalls } from '../src/morning';
import { REMINDER_LIMIT } from '../src/health';
import { forgetReminders, syncDoses, syncMorning, syncReminder, syncReport } from '../src/reminders.native';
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
  expect(n.scheduleNotificationAsync.mock.calls[0][0]).toMatchObject({ content: { title: 'D vitamini zamanı', sound: 'kombiqo_ding.wav' }, trigger: { type: 'weekly', hour: 9, minute: 0 } });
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
it('ships the sound it asks for, short enough for Apple', async () => {
  await syncDoses(plan);
  const file = `assets/sounds/${n.scheduleNotificationAsync.mock.calls[0][0].content.sound}`;
  expect(existsSync(file)).toBe(true);
  expect(readFileSync('app.config.ts', 'utf8')).toContain(`./${file}`);
  // Apple plays its own sound instead of one of 30 seconds or longer. 16 bits, one channel, 44,100 a second.
  expect((readFileSync(file).length - 44) / 88200).toBeLessThan(30);
});
it('calls every morning with other words, and stops when switched off', async () => {
  await syncMorning('07:45', 'Deniz');
  const calls = n.scheduleNotificationAsync.mock.calls.map(([request]) => request);
  expect(calls.map(call => call.trigger.weekday).sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(calls.every(call => call.trigger.hour === 7 && call.trigger.minute === 45)).toBe(true);
  expect(new Set(calls.map(call => call.content.title)).size).toBe(7);
  expect(calls[0].content.title).toBe('Günaydın Deniz, giyindin mi?');
  vi.clearAllMocks();
  n.getAllScheduledNotificationsAsync.mockResolvedValue([{ identifier: 'kombiqo-tomorrow' }, { identifier: 'kombiqo-sabah-3' }, { identifier: 'kombiqo-doz-g-0800' }]);
  await syncMorning('');
  expect(n.cancelScheduledNotificationAsync.mock.calls).toEqual([['kombiqo-sabah-3']]);
});
it('fits them all, the evening and the weekly report too, into the 64 an iPhone keeps', () => { expect(REMINDER_LIMIT + morningCalls().length + 2).toBeLessThanOrEqual(64); });
it('tells of the weekly report on Sunday evening without a sound, and stops when switched off', async () => {
  await syncReport(true);
  expect(n.scheduleNotificationAsync.mock.calls[0][0]).toMatchObject({ identifier: 'kombiqo-karne', content: { sound: false }, trigger: { type: 'weekly', weekday: 1, hour: 20, minute: 0 } });
  await syncReport(false);
  expect(n.cancelScheduledNotificationAsync).toHaveBeenCalledWith('kombiqo-karne');
});
it('forgets every kind of reminder and what was already shown', async () => {
  const ids = ['kombiqo-doz-d-0-0900', 'kombiqo-sabah-3'];
  n.getAllScheduledNotificationsAsync.mockResolvedValue(ids.map(identifier => ({ identifier })));
  await forgetReminders();
  const gone = n.cancelScheduledNotificationAsync.mock.calls.map(([id]) => id);
  for (const id of ['kombiqo-tomorrow', 'kombiqo-karne', ...ids]) expect(gone).toContain(id);
  expect(n.dismissAllNotificationsAsync).toHaveBeenCalled();
  expect(n.scheduleNotificationAsync).not.toHaveBeenCalled();
});
