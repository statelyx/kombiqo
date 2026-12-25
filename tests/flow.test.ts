import { describe, expect, it } from 'vitest';
import { dailyLooks, dailyOutfits } from '../src/daily';
import { placeOutfit, plansOn, settledOutfit, upcoming } from '../src/day-planner';
import { AppData, createBackup, DEMO_ITEMS, emptyData, Outfit, outfitId, parseBackup, removeItem } from '../src/domain';
import { longUnworn, markWorn, sendToWash } from '../src/wardrobe-tools';
import { nextMeal, isEaten, toggleMeal, Wellness } from '../src/wellness';

const now = new Date('2099-12-25T09:30:00+03:00'), today = '2099-12-25';
const pick = (...categories: string[]): Outfit => { const itemIds = categories.map(category => DEMO_ITEMS.find(item => item.category === category)!.id); return { id: outfitId(itemIds, 'Günlük'), itemIds, occasion: 'Günlük', title: 'Deneme', reason: '' }; };
const outfit = pick('Üstler', 'Altlar', 'Ayakkabılar'), other = pick('Dış giyim', 'Üstler', 'Altlar', 'Ayakkabılar');
const data: AppData = { ...emptyData(), items: DEMO_ITEMS.map(item => ({ ...item, occasions: ['Günlük'] })) };

describe('one outfit travels through the app', () => {
  it('shows the outfit put on a day in the daily outfit, and in no other day', () => {
    const planned = placeOutfit(data, outfit, today);
    expect(dailyOutfits(planned, now, undefined, 1)[0].outfit).toEqual(outfit);
    expect(settledOutfit(planned, '2099-12-26', now)).toBeUndefined();
    expect(dailyLooks(planned, now, undefined, 1)[0].look).toHaveLength(3);
  });
  it('replaces the whole-day outfit instead of adding a second one', () => {
    const twice = placeOutfit(placeOutfit(data, outfit, today), other, today);
    expect(plansOn(twice, today)).toHaveLength(1);
    expect(settledOutfit(twice, today, now)).toEqual(other);
  });
  it('joins an existing plan and keeps its details', () => {
    const dinner = { id: 'p', title: 'Yemek', date: today, time: '19:30', endTime: '23:00', city: 'İstanbul', venue: 'Moda', outdoors: false, occasion: 'Dışarıda' as const };
    const joined = placeOutfit({ ...data, plans: [dinner] }, outfit, today, 'p');
    expect(joined.plans).toEqual([{ ...dinner, outfit }]);
    expect(upcoming(joined, new Date('2099-12-26T00:30:00+03:00'))).toEqual([]);
  });
  it('keeps showing what was worn after its pieces go to the wash', () => {
    const worn = sendToWash(markWorn(data, other, today), other);
    expect(worn.items.filter(item => item.laundry).map(item => item.category).sort()).toEqual(['Altlar', 'Üstler']);
    expect(dailyOutfits(worn, now, undefined, 1)[0].outfit).toEqual(other);
    expect(settledOutfit(worn, '2099-12-26', now)).toBeUndefined();
  });
  it('keeps the worn outfit in a backup and forgets it with its pieces', () => {
    const worn = markWorn(data, outfit, today);
    expect(parseBackup(createBackup(worn)).worn).toEqual({ date: today, outfit });
    expect(removeItem(worn, outfit.itemIds[0]).worn).toBeUndefined();
  });
  it('points out a piece only after three weeks', () => {
    const items = [{ ...DEMO_ITEMS[0], lastWorn: '2099-12-10' }, { ...DEMO_ITEMS[1], lastWorn: '2099-11-15' }, DEMO_ITEMS[2]];
    expect(longUnworn(items, today)).toEqual({ item: items[1], days: 40 });
    expect(longUnworn(items.slice(0, 1), today)).toBeUndefined();
  });
});

describe('next meal', () => {
  const w: Wellness = { sex: 'Kadın', age: 30, height: 168, startWeight: 62, activity: 1, goal: 'koru', diet: 'Her şeyi yerim', avoid: [], weights: [], days: {} } as unknown as Wellness;
  it('follows the clock and skips what was eaten', () => {
    expect(nextMeal(w, today, 9)?.meal.slot).toBe('Kahvaltı');
    const lunch = nextMeal(w, today, 12)!;
    expect(lunch.meal.slot).toBe('Öğle');
    const eaten = toggleMeal(w, today, lunch);
    expect(isEaten(eaten, today, 'Öğle')).toBe(true);
    expect(nextMeal(eaten, today, 12)?.meal.slot).toBe('Ara öğün');
    expect(isEaten(toggleMeal(eaten, today, lunch), today, 'Öğle')).toBe(false);
  });
});
