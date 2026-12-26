import { describe, expect, it } from 'vitest';
import { dailyOutfits } from '../src/daily';
import { heldUp, placeOutfit, settledOutfit } from '../src/day-planner';
import { AppData, createBackup, DEMO_ITEMS, emptyData, Garment, Outfit, outfitId, parseBackup } from '../src/domain';
import { addedOn, forgottenPieces, freshOutfits, letRest, waitingPieces } from '../src/forgotten';
import { cleanLeft, loads, setLaundry, washDue, washNote, wearsSinceWash } from '../src/laundry';
import { markWorn } from '../src/wardrobe-tools';

const now = new Date('2099-12-25T09:30:00+03:00'), today = '2099-12-25';
// The sample wardrobe as if it were the person's own.
const own = DEMO_ITEMS.map((item): Garment => ({ ...item, demo: undefined })), data: AppData = { ...emptyData(), items: own };
const made = (...ids: string[]): Outfit => ({ id: outfitId(ids, 'Günlük'), itemIds: ids, occasion: 'Günlük', title: 'Deneme', reason: '' });
const outfit = made('demo-1', 'demo-4', 'demo-7'), item = (from: AppData, id: string) => from.items.find(entry => entry.id === id)!;

describe('laundry basket', () => {
  it('asks to wash a tee after one wear and jeans after three', () => {
    let worn = markWorn(data, outfit, '2099-12-20');
    expect([washDue(item(worn, 'demo-1')), washDue(item(worn, 'demo-4')), washDue(item(worn, 'demo-7'))]).toEqual([true, false, false]);
    worn = markWorn(markWorn(worn, outfit, '2099-12-21'), outfit, '2099-12-22');
    expect(washDue(item(worn, 'demo-4'))).toBe(true);
  });
  it('starts counting again after a wash, and does not blame wears from before it counted', () => {
    const before = { ...data, items: own.map(entry => entry.id === 'demo-4' ? { ...entry, wearCount: 9 } : entry) };
    expect(wearsSinceWash(item(before, 'demo-4'))).toBe(0);
    const worn = markWorn(before, outfit, today);
    expect(wearsSinceWash(item(worn, 'demo-4'))).toBe(1);
    const clean = setLaundry(setLaundry(worn, ['demo-4'], true), ['demo-4'], false);
    expect([wearsSinceWash(item(clean, 'demo-4')), item(clean, 'demo-4').wearCount, item(clean, 'demo-4').laundry]).toEqual([0, 10, false]);
  });
  it('takes a worn piece out of the basket', () => {
    const worn = markWorn(setLaundry(data, ['demo-1'], true), outfit, today);
    expect([item(worn, 'demo-1').laundry, wearsSinceWash(item(worn, 'demo-1'))]).toEqual([false, 1]);
  });
  it('leaves a piece in the basket when a day that has passed is filled in later', () => {
    const late = markWorn(setLaundry(data, ['demo-1'], true), outfit, '2020-01-05');
    expect([item(late, 'demo-1').laundry, item(late, 'demo-1').wearCount]).toEqual([true, 1]);
  });
  it('never suggests a piece from the basket, not even in an outfit put on today', () => {
    const planned = setLaundry(placeOutfit(data, outfit, today), ['demo-1'], true);
    expect(settledOutfit(planned, today, now)).toBeUndefined();
    expect(heldUp(planned, now)).toEqual(outfit);
    expect(washNote(outfit, planned.items)).toBe('Beyaz tişört kirli sepetinde');
    const days = dailyOutfits(planned, now);
    expect(days).toHaveLength(7);
    expect(days.some(day => day.outfit.itemIds.includes('demo-1'))).toBe(false);
    const clean = setLaundry(planned, ['demo-1'], false);
    expect(settledOutfit(clean, today, now)).toEqual(outfit);
    expect(heldUp(clean, now)).toBeUndefined();
  });
  it('keeps the outfit of a later day, by then it may be clean', () => {
    const planned = setLaundry(placeOutfit(data, outfit, '2099-12-27'), ['demo-1'], true);
    expect(settledOutfit(planned, '2099-12-27', now)).toEqual(outfit);
  });
  it('sorts every piece into one load', () => {
    const sorted = loads(own.filter(entry => ['demo-1', 'demo-2', 'demo-4', 'demo-10', 'demo-20'].includes(entry.id)));
    expect(sorted.map(load => [load.name, load.items.map(entry => entry.id)])).toEqual([['Beyazlar ve açıklar', ['demo-1']], ['Renkliler', ['demo-20']], ['Koyular ve jeanler', ['demo-2', 'demo-4']], ['Narinler', ['demo-10']]]);
    const all = own.filter(entry => entry.category === 'Altlar').length;
    expect(cleanLeft(setLaundry(data, ['demo-4'], true).items)).toEqual([{ category: 'Altlar', count: all - 1 }]);
  });
});

describe('forgotten pieces', () => {
  const at = (id: string, values: Partial<Garment>): AppData => ({ ...data, items: own.map(entry => entry.id === id ? { ...entry, ...values } : entry) });
  it('counts from the last wear, or from the day the piece was added', () => {
    expect(waitingPieces(at('demo-10', { lastWorn: '2099-11-15' }), today)).toMatchObject([{ days: 40, never: false }]);
    expect(addedOn({ ...own[0], id: `item-${Date.parse('2099-11-25T10:00:00Z')}-ab12` })).toBe('2099-11-25');
    expect(waitingPieces(at('demo-10', { addedAt: '2099-11-25' }), today)).toMatchObject([{ days: 30, never: true }]);
    expect(waitingPieces(data, today)).toEqual([]);
    expect(forgottenPieces(waitingPieces(at('demo-10', { lastWorn: '2099-12-10' }), today))).toEqual([]);
  });
  it('leaves out what is in the basket, a sample, out of season, only wanted, or asked to rest', () => {
    const old = { lastWorn: '2099-10-01' };
    for (const values of [{ laundry: true }, { demo: true }, { wanted: true }, { seasons: ['Yaz'] }, { name: 'Keten gömlek' }]) expect(waitingPieces(at('demo-10', { ...old, ...values }), today)).toEqual([]);
    const rested = letRest(at('demo-10', old), 'demo-10', today);
    expect(waitingPieces(rested, today)).toEqual([]);
    expect(waitingPieces(rested, '2100-01-25')).toHaveLength(1);
  });
  it('dresses the piece three different ways that are new to the person', () => {
    for (const id of ['demo-10', 'demo-21', 'demo-12', 'demo-24']) {
      const first = freshOutfits(data, item(data, id), { today });
      expect(first).toHaveLength(3);
      expect(first.every(entry => entry.itemIds.includes(id))).toBe(true);
      expect(new Set(first.map(entry => entry.itemIds.slice().sort().join())).size).toBe(3);
      const known = { ...setLaundry(data, ['demo-7'], true), saved: [first[0]], plans: placeOutfit(data, first[1], '2099-12-27').plans };
      const next = freshOutfits(known, item(known, id), { today });
      expect(next.some(entry => [first[0].id, first[1].id].includes(entry.id) || entry.itemIds.includes('demo-7'))).toBe(false);
      expect(freshOutfits(data, item(data, id), { today, shown: first.map(entry => entry.id) }).some(entry => first.some(other => other.id === entry.id))).toBe(false);
    }
  });
  it('survives a backup', () => {
    const value = letRest(setLaundry(setLaundry(at('demo-10', { addedAt: '2099-11-25' }), ['demo-10'], true), ['demo-10'], false), 'demo-10', today);
    expect(parseBackup(createBackup(value))).toEqual(JSON.parse(JSON.stringify(value)));
  });
});
