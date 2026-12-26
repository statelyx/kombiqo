import { beforeEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ saveData: vi.fn(), clearLeftovers: vi.fn(), forgetPlaces: vi.fn(), forgetWeather: vi.fn(), forgetReminders: vi.fn(), syncWidget: vi.fn(), removeAllPhotos: vi.fn(), forgetSmallPhotos: vi.fn(), forgetWornPhotos: vi.fn(), clearBackupFiles: vi.fn() }));
vi.mock('../src/storage', () => m); vi.mock('../src/location', () => m); vi.mock('../src/weather-client', () => m); vi.mock('../src/reminders', () => m); vi.mock('../src/widget', () => m);
vi.mock('../src/photos', () => m); vi.mock('../src/small-photo', () => m); vi.mock('../src/worn-photo', () => m); vi.mock('../src/backup', () => m);
import { emptyData } from '../src/domain';
import { forgetEverything } from '../src/sign-out';
const { saveData, ...rest } = m;
beforeEach(() => { vi.resetAllMocks(); });
it('empties the record, the widget and everything around them', async () => {
  expect(await forgetEverything()).toBe(true);
  expect(saveData).toHaveBeenCalledWith(emptyData());
  expect(m.syncWidget).toHaveBeenCalledWith(emptyData());
  for (const step of Object.values(rest)) expect(step).toHaveBeenCalledTimes(1);
});
it('touches nothing else when the record cannot be emptied', async () => {
  saveData.mockRejectedValue(new Error('full'));
  await expect(forgetEverything()).rejects.toThrow();
  for (const step of Object.values(rest)) expect(step).not.toHaveBeenCalled();
});
it('goes on when one part fails, and says so', async () => {
  m.forgetReminders.mockRejectedValue(new Error('no'));
  expect(await forgetEverything()).toBe(false);
  expect(m.removeAllPhotos).toHaveBeenCalled();
});
