import { describe, expect, it } from 'vitest';
import { Draft, REMINDER_LIMIT, courseEnd, dosesOn, emptyHealth, firstDose, isHealth, isOver, lastDose, nextDose, reminderPlan, removeMedicine, saveMedicine, scheduleText, spreadDays, stamp, startTimes, toggleDose, validateDraft } from '../src/health';
import { createBackup, emptyData, parseBackup } from '../src/domain';
import { addDays } from '../src/day-date';

const NOW = '2026-12-26T15:00'; // a Saturday
const draft = (values: Partial<Draft> = {}): Draft => ({ id: 'd', name: 'D vitamini', kind: 'Vitamin', days: [0, 3], times: ['09:00'], remind: true, ...values });
const daily = [0, 1, 2, 3, 4, 5, 6];
const all = (health: ReturnType<typeof emptyHealth>, from: string, days: number) => Array.from({ length: days }, (_, i) => dosesOn(health, addDays(from, i))).flat();

describe('spreading over the week', () => {
  it('keeps the days as far apart as possible, whatever day it starts on', () => {
    for (let first = 0; first < 7; first++) for (let count = 1; count <= 7; count++) {
      const days = spreadDays(count, first), gaps = days.map((day, i) => i + 1 < days.length ? days[i + 1] - day : days[0] + 7 - day);
      expect(new Set(days).size).toBe(count);
      expect(days).toContain(first);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
    }
    expect(spreadDays(2, 0)).toEqual([0, 3]);
  });
  it('offers as many different hours as asked', () => { for (let n = 1; n <= 6; n++) expect(new Set(startTimes(n)).size).toBe(n); });
  it('says the plan in words', () => {
    expect(scheduleText({ days: [0, 3], times: ['09:00'] })).toBe('Pazartesi ve Perşembe, saat 09:00');
    expect(scheduleText({ days: daily, times: ['08:00', '14:00', '20:00'] })).toBe('Her gün, saat 08:00, 14:00 ve 20:00');
  });
});
describe('the plan', () => {
  it('gives twice a week exactly two doses in every seven days', () => {
    const health = saveMedicine(emptyHealth(), draft(), NOW);
    for (let i = 0; i < 20; i++) expect(all(health, addDays('2026-12-27', i), 7)).toHaveLength(2);
  });
  it('does not call hours before it was added missed', () => {
    const health = saveMedicine(emptyHealth(), draft({ days: daily, times: ['09:00', '21:00'] }), NOW);
    expect(dosesOn(health, '2026-12-26').map(dose => dose.time)).toEqual(['21:00']);
    expect(dosesOn(health, '2026-12-25')).toEqual([]);
    expect(dosesOn(health, '2026-12-27')).toHaveLength(2);
  });
  it('gives a course every dose, also when it starts in the evening', () => {
    const health = saveMedicine(emptyHealth(), draft({ days: daily, times: ['09:00', '21:00'], course: 7 }), NOW), item = health.items[0];
    expect(all(health, '2026-12-26', 30)).toHaveLength(14);
    expect(lastDose(item)).toBe('2027-01-02T09:00');
    expect(isOver(item, item.end!)).toBe(true);
    expect(courseEnd('2026-12-26T21:00', 7)).toBe('2027-01-02T21:00');
  });
  it('keeps start and end when only the name changes, and restarts from now when the hours change', () => {
    const health = saveMedicine(emptyHealth(), draft({ days: daily, course: 7 }), NOW), later = '2026-12-28T10:00';
    const renamed = saveMedicine(health, draft({ days: daily, course: 6, name: 'D3' }), later);
    expect(renamed.items[0]).toMatchObject({ name: 'D3', start: health.items[0].start, end: health.items[0].end });
    const moved = saveMedicine(health, draft({ days: daily, course: 6, times: ['08:00'] }), later);
    expect(moved.items[0].start).toBe(later);
    expect(dosesOn(moved, '2026-12-28')).toEqual([]);
  });
  it('finds the next dose a week ahead when today is over', () => {
    expect(firstDose({ days: [5], times: ['09:00'] }, NOW)).toBe('2027-01-02T09:00');
    expect(firstDose({ days: [5], times: ['15:00'] }, NOW)).toBe('2026-12-26T15:00');
  });
  it('ticks, unticks and moves on to the next dose', () => {
    let health = saveMedicine(emptyHealth(), draft({ days: daily, times: ['16:00', '21:00'] }), NOW);
    health = toggleDose(health, '2026-12-26', 'd@16:00');
    expect(nextDose(health, '2026-12-26')?.time).toBe('21:00');
    expect(toggleDose(health, '2026-12-26', 'd@16:00').taken).toEqual({});
    expect(removeMedicine(health, 'd').items).toEqual([]);
    expect(dosesOn(removeMedicine(health, 'd'), '2026-12-26')).toEqual([]);
  });
  it('follows the day in Turkey', () => { expect(stamp(new Date('2026-12-26T21:30:00Z'))).toBe('2026-12-27T00:30'); });
  it('refuses unclear forms', () => {
    const { items } = saveMedicine(emptyHealth(), draft(), NOW);
    expect(validateDraft(draft(), items)).toBe('');
    expect(validateDraft(draft({ id: 'x', name: ' d vitamini ' }), items)).toContain('zaten');
    for (const bad of [{ name: ' ' }, { days: [] }, { times: ['09:00', '09:00'] }, { course: 0 }, { course: NaN }, { course: 400 }]) expect(validateDraft(draft(bad), [])).not.toBe('');
  });
});
describe('reminders', () => {
  const health = (...drafts: Draft[]) => drafts.reduce((sum, entry) => saveMedicine(sum, entry, NOW), emptyHealth());
  it('repeats by itself: one a day, or one per chosen weekday', () => {
    expect(reminderPlan(health(draft({ days: daily })), NOW).reminders.map(entry => entry.at)).toEqual([{ time: '09:00' }]);
    expect(reminderPlan(health(draft()), NOW).reminders.map(entry => entry.at)).toEqual([{ day: 0, time: '09:00' }, { day: 3, time: '09:00' }]);
  });
  it('joins what is taken at the same hour, naming only what is due that day', () => {
    const { reminders } = reminderPlan(health(draft(), draft({ id: 'b', name: 'B12', days: daily, amount: '1 tablet', food: 'Tok karnına' })), NOW);
    expect(reminders).toHaveLength(7);
    expect(reminders[0].body).toBe('D vitamini, B12 (1 tablet, tok karnına)');
    expect(reminders[1]).toMatchObject({ title: 'B12 zamanı', body: '1 tablet, tok karnına' });
  });
  it('stops with a course and skips doses already taken', () => {
    const course = health(draft({ days: daily, times: ['16:00'], course: 5 }));
    expect(reminderPlan(course, NOW).reminders).toHaveLength(5);
    expect(reminderPlan(toggleDose(course, '2026-12-26', 'd@16:00'), NOW).reminders).toHaveLength(4);
    expect(reminderPlan(course, '2027-02-01T09:00').reminders).toEqual([]);
  });
  it('never asks for more than the phone keeps, and says so', () => {
    const { reminders, until } = reminderPlan(health(draft(), draft({ id: 'a', name: 'A', days: daily, times: startTimes(4), course: 30 })), NOW);
    expect(reminders).toHaveLength(REMINDER_LIMIT);
    expect(until).toBe(reminders[REMINDER_LIMIT - 1].id.slice(2));
    expect(reminders.filter(entry => entry.id.startsWith('h-'))).toHaveLength(2);
  });
  it('rings on the chosen dates only, however far away, and then is over', () => {
    const plan = health(draft({ days: [], dates: ['2027-06-15', '2026-12-28'], times: ['10:30'] })), item = plan.items[0];
    expect(reminderPlan(plan, NOW).reminders.map(entry => entry.at)).toEqual([{ date: '2026-12-28', time: '10:30' }, { date: '2027-06-15', time: '10:30' }]);
    expect(all(plan, '2026-12-26', 200).map(dose => dose.date)).toEqual(['2026-12-28', '2027-06-15']);
    expect(scheduleText(item)).toBe('28 Aralık ve 15 Haziran, saat 10:30');
    expect(firstDose(item, '2027-01-01T00:00')).toBe('2027-06-15T10:30');
    expect(lastDose(item)).toBe('2027-06-15T10:30');
    expect([isOver(item, '2027-06-15T23:59'), isOver(item, '2027-06-16T00:00')]).toEqual([false, true]);
    expect(isHealth(plan)).toBe(true);
    expect(saveMedicine(plan, draft({ days: [], dates: item.dates, times: ['10:30'], name: 'D3' }), '2026-12-27T09:00').items[0]).toMatchObject({ name: 'D3', start: NOW, end: item.end });
    expect(saveMedicine(plan, draft(), NOW).items[0]).toMatchObject({ dates: undefined, end: undefined, days: [0, 3] });
  });
  it('refuses dates that are missing or already past', () => {
    for (const dates of [[], ['2026-12-25'], ['2026-12-26']]) expect(validateDraft(draft({ dates }), [], NOW)).not.toBe('');
    expect(validateDraft(draft({ dates: ['2026-12-26'], times: ['15:01'] }), [], NOW)).toBe('');
  });
  it('is quiet when reminders are off', () => { expect(reminderPlan(health(draft({ remind: false })), NOW).reminders).toEqual([]); });
});
describe('the stored record', () => {
  it('comes back from a backup and older records still open', () => {
    const health = toggleDose(saveMedicine(emptyHealth(), draft({ course: 30, amount: ' ' }), NOW), '2026-12-28', 'd@09:00');
    expect(isHealth(health)).toBe(true);
    expect(parseBackup(createBackup({ ...emptyData(), health })).health).toEqual(JSON.parse(JSON.stringify(health)));
    expect(parseBackup(createBackup(emptyData())).health).toBeUndefined();
    expect(isHealth({ items: [{ ...health.items[0], times: ['25:00'] }], taken: {} })).toBe(false);
  });
});
