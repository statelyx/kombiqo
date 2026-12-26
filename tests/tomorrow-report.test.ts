import { describe, expect, it } from 'vitest';
import { DEMO_ITEMS, createBackup, emptyData, parseBackup, removeItem } from '../src/domain';
import { placeOutfit } from '../src/day-planner';
import { emptyHealth, saveMedicine, toggleDose } from '../src/health';
import { headline, reportWeek, weekText, weeklyReport } from '../src/report';
import { isEvening, nextMorning, reminders, tomorrowOf } from '../src/tomorrow';
import { markWorn, wearLog } from '../src/wardrobe-tools';
import { Wellness, editDay } from '../src/wellness';

const data = { ...emptyData(), items: DEMO_ITEMS.map(item => ({ ...item })) };
const at = (text: string) => new Date(`${text}:00+03:00`);
const look = (...itemIds: string[]) => ({ id: itemIds.join(), itemIds, occasion: 'Günlük' as const, title: 'T', reason: '' });
const wellness: Wellness = { height: 175, age: 30, sex: 'Erkek', activity: 1, goal: 'koru', pace: .5, diet: 'Her şeyi yerim', avoid: [], care: false, startWeight: 75, weights: [], days: {} };
const entry = (kcal: number) => ({ id: String(kcal), name: 'x', kcal, protein: 1, carbs: 1, fat: 1 });

describe('tomorrow', () => {
  it('means the coming morning, also after midnight', () => {
    expect(nextMorning(at('2026-12-26T21:00'))).toBe('2026-12-27');
    expect(nextMorning(at('2026-12-27T01:30'))).toBe('2026-12-27');
    expect([at('2026-12-26T17:59'), at('2026-12-26T18:00'), at('2026-12-27T03:59'), at('2026-12-27T04:00')].map(isEvening)).toEqual([false, true, true, false]);
  });
  it('gathers clothes, meals and doses, and keeps an outfit that was chosen', () => {
    const now = at('2026-12-26T21:00'), health = saveMedicine(emptyHealth(), { id: 'd', name: 'D vitamini', kind: 'Vitamin', days: [6], times: ['09:00'], remind: false }, '2026-12-26T10:00');
    const next = tomorrowOf({ ...data, wellness, health }, now);
    expect(next.outfit).toBeDefined(); expect(next.planId).toBeUndefined(); expect(next.meals.length).toBe(4); expect(next.doses.map(dose => dose.time)).toEqual(['09:00']);
    const chosen = tomorrowOf(placeOutfit(data, look('demo-1', 'demo-4', 'demo-7'), next.date), now);
    expect(chosen.outfit?.itemIds).toEqual(['demo-1', 'demo-4', 'demo-7']); expect(chosen.planId).toBe('gun-2026-12-27'); expect(chosen.plans).toEqual([]);
  });
  it('gives no calorie menu to someone it must not guide', () => { expect(tomorrowOf({ ...data, wellness: { ...wellness, age: 16 } }, at('2026-12-26T21:00')).meals).toEqual([]); });
  it('warns of dirty clothes and rain', () => {
    const weather = { label: '', temperature: '8°', rain: true, low: 8, wind: 2 };
    expect(reminders([{ ...DEMO_ITEMS[0], laundry: true }, DEMO_ITEMS.find(item => item.id === 'demo-7')!], weather).map(tip => tip.icon)).toEqual(['water-outline', 'umbrella-outline', 'rainy-outline']);
    expect(reminders([DEMO_ITEMS[0]])).toEqual([]);
  });
});
describe('wear history', () => {
  it('keeps one outfit a day and the day an older version had stored', () => {
    const old = { ...data, worn: { date: '2026-12-20', outfit: look('demo-1') } };
    const next = markWorn(markWorn(old, look('demo-2'), '2026-12-22'), look('demo-3'), '2026-12-22');
    expect(wearLog(next).map(day => [day.date, day.outfit.itemIds[0]])).toEqual([['2026-12-20', 'demo-1'], ['2026-12-22', 'demo-3']]);
  });
  it('fills in a past day without touching today or counting twice', () => {
    const today = markWorn(data, look('demo-1'), '2026-12-26'), next = markWorn(markWorn(today, look('demo-1', 'demo-4'), '2026-12-24'), look('demo-1', 'demo-4'), '2026-12-24');
    expect(next.worn?.date).toBe('2026-12-26');
    expect(next.items.find(item => item.id === 'demo-1')).toMatchObject({ lastWorn: '2026-12-26', wearCount: 2 });
    expect(next.items.find(item => item.id === 'demo-4')).toMatchObject({ lastWorn: '2026-12-24', wearCount: 1 });
  });
  it('stays bounded, survives a backup and forgets a deleted piece', () => {
    let all = data as typeof data & ReturnType<typeof markWorn>;
    for (let day = 0; day < 80; day++) all = markWorn(all, look('demo-1', 'demo-4'), new Date(Date.UTC(2026, 9, 1 + day)).toISOString().slice(0, 10));
    expect(all.wears!.length).toBe(60);
    expect(parseBackup(createBackup(all)).wears).toEqual(all.wears);
    expect(removeItem(all, 'demo-4').wears!.every(day => day.outfit.itemIds.join() === 'demo-1')).toBe(true);
    expect(removeItem(removeItem(all, 'demo-4'), 'demo-1').wears).toEqual([]);
  });
});
describe('weekly report', () => {
  const now = at('2026-12-26T21:00');
  it('looks back on the finished week on a Monday', () => { expect(reportWeek('2026-12-28')).toBe('2026-12-21'); expect(reportWeek('2026-12-27')).toBe('2026-12-21'); expect(reportWeek('2026-12-29')).toBe('2026-12-28'); });
  it('counts only what was noted', () => {
    const worn = markWorn(markWorn(data, look('demo-1', 'demo-4'), '2026-12-22'), look('demo-2', 'demo-4'), '2026-12-24'), report = weeklyReport(worn, '2026-12-21', now);
    expect(report).toMatchObject({ dressed: 2, pieces: 3, over: false, favourite: { times: 2, item: { id: 'demo-4' } }, moves: 0 });
    expect(report.food).toBeUndefined(); expect(report.doses).toBeUndefined(); expect(report.days[6].ahead).toBe(true);
    expect(report.colors.reduce((sum, color) => sum + color.share, 0)).toBeCloseTo(1);
    expect(headline(weeklyReport(data, '2026-12-21', now))).toBe('Haftan burada birikecek.');
  });
  it('averages finished days with an entry, never today or an empty day', () => {
    let w = editDay(wellness, '2026-12-22', day => ({ ...day, entries: [entry(2000)], water: 8 }));
    w = editDay(w, '2026-12-24', day => ({ ...day, entries: [entry(1000), entry(600)], water: 4 })); w = editDay(w, '2026-12-26', day => ({ ...day, entries: [entry(300)] }));
    expect(weeklyReport({ ...data, wellness: w }, '2026-12-21', now)).toMatchObject({ food: { days: 3, kcal: 1800 }, water: { days: 2, average: 6, full: 1 } });
    expect(weeklyReport({ ...data, wellness: { ...w, care: true } }, '2026-12-21', now).food?.goal).toBeUndefined();
  });
  it('does not count doses that are still to come', () => {
    const health = toggleDose(saveMedicine(emptyHealth(), { id: 'd', name: 'D', kind: 'Vitamin', days: [0, 1, 2, 3, 4, 5, 6], times: ['09:00', '22:00'], remind: false }, '2026-12-25T08:00'), '2026-12-25', 'd@09:00');
    expect(weeklyReport({ ...data, health }, '2026-12-21', now).doses).toEqual({ taken: 1, due: 3 });
  });
  it('offers the planned outfit of a past day without a note', () => { expect(weeklyReport(placeOutfit(data, look('demo-1'), '2026-12-23'), '2026-12-21', now).days[2].planned?.itemIds).toEqual(['demo-1']); });
  it('writes a week across two months', () => { expect([weekText('2026-12-21', '2026-12-27'), weekText('2026-12-28', '2027-01-03')]).toEqual(['21–27 Aralık', '28 Aralık – 3 Ocak']); });
});
