import { describe, expect, it } from 'vitest';
import { DISHES, FOOD_NAMES, itemOf } from '../src/dishes';
import { FOODS } from '../src/foods';
import { estimate, readMeal } from '../src/meal-text';

const read = (text: string) => { const { found, unknown } = readMeal(text); return [found.map(({ item, grams }) => [item.id, grams]), unknown]; };
const only = (text: string) => readMeal(text).found.map(({ item }) => item.id);

describe('dishes', () => {
  it('are built only from known foods and give plausible energy', () => {
    for (const [id, dish] of Object.entries(DISHES)) {
      expect(id in FOODS, id).toBe(false);
      for (const [food] of dish.parts) expect(FOODS[food], `${id}: ${food}`).toBeDefined();
      const item = itemOf(id), { kcal, spread } = estimate({ item, grams: item.grams });
      expect(kcal, id).toBeLessThan(900);
      expect(spread, id).toBeGreaterThan(0);
    }
    for (const id of Object.keys(FOOD_NAMES)) expect(FOODS[id], id).toBeDefined();
  });
  it('are always the sum of their ingredients', () => {
    const item = itemOf('kuruFasulye'), full = estimate({ item, grams: item.grams });
    expect(full.kcal).toBeCloseTo(DISHES.kuruFasulye.parts.reduce((sum, [food, grams]) => sum + FOODS[food].per100[0] * grams / 100, 0));
    expect(estimate({ item, grams: item.grams / 2 }).kcal).toBeCloseTo(full.kcal / 2);
  });
  it('are found by their own name', () => {
    for (const [id, dish] of Object.entries(DISHES)) for (const name of [dish.name.replace(/\(.*\)/, ''), ...(dish.also ?? [])]) expect(only(name), name).toEqual([id]);
    for (const [id, names] of Object.entries(FOOD_NAMES)) for (const name of names) expect(only(name), name).toEqual([id]);
  });
});

describe('reading a meal', () => {
  it('understands how people write', () => {
    expect(only('kuru fasülye pilav')).toEqual(['kuruFasulye', 'pilav']);
    expect(only('KURU FASULYE, PİLAV VE CACIK yedim')).toEqual(['kuruFasulye', 'pilav', 'cacik']);
    expect(only('karnıyarık yanında bulgur pilavı ve ayranı')).toEqual(['karniyarik', 'bulgurPilavi', 'ayran']);
    expect(only('kuru üzüm, kuru köfte')).toEqual(['kuruUzum', 'kuruKofte']);
  });
  it('reads amounts', () => {
    expect(read('pilav 200 gram')).toEqual([[['pilav', 200]], []]);
    expect(read('200g tavuk göğsü, 1,5 porsiyon pilav')).toEqual([[['tavuk', 200], ['pilav', 270]], []]);
    expect(read('5 köfte, 2 dilim ekmek')).toEqual([[['kofte', 125], ['beyazEkmek', 50]], []]);
    expect(read('yarım porsiyon iskender')[0]).toEqual([['iskender', 158]]);
    expect(read('yarım ekmek')[0]).toEqual([['beyazEkmek', 100]]);
    expect(read('bir buçuk lahmacun')[0]).toEqual([['lahmacun', 278]]);
    expect(read('bir su bardağı ayran, 2 çay kaşığı şeker')).toEqual([[['ayran', 200], ['seker', 10]], []]);
    expect(read('yarım ekmek döner')[0]).toEqual([['durumEt', 225]]);
  });
  it('reports what it does not know instead of dropping it', () => {
    expect(read('sushi ve pilav')).toEqual([[['pilav', 180]], ['sushi']]);
    expect(read('')).toEqual([[], []]);
    expect(read('şekersiz çay')).toEqual([[['cay', 100]], []]);
  });
});
