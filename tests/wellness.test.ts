import { describe, expect, it } from 'vitest';
import { createBackup, emptyData, parseBackup, readStored } from '../src/domain';
import { FOODS, MEALS, SLOTS } from '../src/foods';
import { DIETS, Goal, Wellness, bmi, dayLog, dayMenu, editDay, emptySlots, guided, logWeight, mealFits, milestones, parseNumber, swapMeal, targets, total, validateWellness, weekFrom } from '../src/wellness';
import { AVOID, AVOIDS, AVOID_GROUPS, AvoidId, avoidedIn } from '../src/avoid';
import { CATEGORIES, iconOf } from '../src/food-catalog';
import { DISHES } from '../src/dishes';
import { readFileSync } from 'node:fs';

const person = (extra: Partial<Wellness> = {}): Wellness => ({ height: 170, age: 30, sex: 'Kadın', activity: 1, goal: 'koru', pace: .5, diet: 'Her şeyi yerim', avoid: [], care: false, startWeight: 70, weights: [], days: {}, ...extra });
const TODAY = '2026-12-25';

describe('calorie targets', () => {
  it('follows Mifflin-St Jeor', () => {
    expect(targets(person()).resting).toBe(1452); // 700 + 1062.5 - 150 - 161
    expect(targets(person({ sex: 'Erkek' })).resting).toBe(1618);
    expect(targets(person()).kcal).toBe(2000);
  });
  it('turns the chosen pace into a deficit', () => {
    const goal = targets(person({ goal: 'ince', target: 63, pace: .25 }));
    expect(goal.kcal).toBe(1720);
    expect(goal.weekly).toBeCloseTo(-.25, 1);
  });
  it('never goes under the floor, a quarter below needs, or above needs', () => {
    for (const sex of ['Kadın', 'Erkek', 'Belirtmek istemiyorum'] as const) for (const height of [150, 170, 190]) for (const kg of [50, 70, 110, 180]) for (const age of [18, 45, 90]) for (const activity of [0, 1, 2, 3]) {
      const goal = targets(person({ sex, height, age, activity, startWeight: kg, goal: 'ince', target: kg - 5 }));
      expect(goal.kcal).toBeGreaterThanOrEqual(Math.min(sex === 'Kadın' ? 1200 : 1500, goal.daily) - 5);
      expect(goal.kcal).toBeGreaterThanOrEqual(goal.daily * .75 - 6);
      expect(goal.kcal).toBeLessThanOrEqual(goal.daily + 5);
      expect(goal.carbs).toBeGreaterThan(0);
    }
  });
  it('returns to maintenance once the goal is reached', () => {
    const w = logWeight(person({ goal: 'ince', target: 65 }), TODAY, 65);
    expect(targets(w).weekly).toBe(0);
    expect(milestones(w).every(step => step.done)).toBe(true);
  });
});

describe('goal limits', () => {
  it('refuses unhealthy or inconsistent goals', () => {
    expect(validateWellness(person({ goal: 'ince', target: 50 }), 70)).toContain('alt sınır');
    expect(validateWellness(person({ goal: 'ince', target: 48 }), 52)).toContain('hazırlayamayız');
    expect(validateWellness(person({ goal: 'ince', target: 75 }), 70)).not.toBe('');
    expect(validateWellness(person({ goal: 'ince' }), 70)).not.toBe('');
    expect(validateWellness(person({ goal: 'kas', target: 95 }), 70)).not.toBe('');
    expect(validateWellness(person({ goal: 'ince', target: 62 }), 70)).toBe('');
    expect(bmi(70, 170)).toBeCloseTo(24.2, 1);
    expect(parseNumber('70,5')).toBe(70.5);
    expect(parseNumber('')).toBeNaN();
  });
  it('gives no calorie guidance to minors or when care is needed', () => {
    expect(guided(person({ age: 17 }))).toBe(false);
    expect(guided(person({ care: true }))).toBe(false);
    expect(guided(person())).toBe(true);
  });
  it('orders milestones from start to target', () => {
    const steps = milestones(logWeight(person({ goal: 'ince', target: 62 }), TODAY, 67.9));
    expect(steps.map(step => step.kg)).toEqual([68, 66, 64, 62]);
    expect(steps.map(step => step.done)).toEqual([true, false, false, false]);
    expect(steps[3].weeks![0]).toBeGreaterThan(steps[1].weeks![0]);
    expect(steps[3].weeks![1]).toBeGreaterThan(steps[3].weeks![0]);
  });
});

const MAJOR: AvoidId[] = ['gluten', 'süt', 'yumurta', 'balık', 'kuruyemiş'];
describe('meal plan', () => {
  it('uses known foods whose energy matches their macros', () => {
    for (const meal of MEALS) for (const [food] of meal.parts) expect(FOODS[food], food).toBeDefined();
    for (const [id, food] of Object.entries(FOODS)) { if (['bira', 'sarap', 'raki'].includes(id)) continue; /* alcohol has energy of its own */ const [kcal, p, c, f] = food.per100; expect(Math.abs(4 * p + 4 * c + 9 * f - kcal), id).toBeLessThanOrEqual(Math.max(22, kcal * .15)); }
  });
  it('offers at least two meals per slot for every diet and any single exclusion', () => {
    for (const diet of DIETS) for (const avoid of [[], ...AVOIDS.map(value => [value]), MAJOR]) for (const slot of SLOTS)
      expect(MEALS.filter(meal => meal.slot === slot && mealFits(meal, { diet, avoid })).length, `${diet} ${avoid} ${slot}`).toBeGreaterThanOrEqual(2);
  });
  it('stays close to the calorie target for a whole week', () => {
    for (const diet of DIETS) for (const avoid of [[], MAJOR]) for (const [goal, kg, activity] of [['ince', 60, 0], ['koru', 70, 1], ['kas', 90, 3]] as [Goal, number, number][]) {
      const w = person({ diet, avoid, goal, activity, height: goal === 'kas' ? 190 : 165, startWeight: kg, target: goal === 'ince' ? 55 : 95 });
      for (const date of weekFrom(TODAY)) {
        const menu = dayMenu(w, date), sum = total(menu.map(entry => entry.nutrition));
        expect(menu.map(entry => entry.meal.slot)).toEqual(SLOTS);
        expect(Math.abs(sum.kcal - targets(w).kcal) / targets(w).kcal, `${diet} ${goal} ${date} ${sum.kcal}`).toBeLessThan(.08);
      }
    }
  });
  it('never plans an excluded food and leaves a slot out when nothing is suitable', () => {
    for (const id of AVOIDS) for (const date of weekFrom(TODAY)) expect(avoidedIn(dayMenu(person({ avoid: [id] }), date).flatMap(entry => entry.parts.map(part => part.food)), [id]), id).toEqual([]);
    const strict = person({ avoid: AVOIDS });
    expect([...dayMenu(strict, TODAY).map(entry => entry.meal.slot), ...emptySlots(strict)].sort()).toEqual([...SLOTS].sort());
  });
  it('lists every exclusion once, with a capital letter and foods that exist', () => {
    expect(AVOID_GROUPS.flatMap(([, ids]) => ids)).toEqual(AVOIDS);
    for (const id of AVOIDS) {
      const { label, foods, contains } = AVOID[id];
      expect(label[0], id).toBe(label[0].toLocaleUpperCase('tr'));
      expect(!!contains || !!foods?.length, id).toBe(true);
      for (const food of foods ?? []) expect(FOODS[food], food).toBeDefined();
    }
    // Written by 1.1.0, still valid.
    expect(MAJOR.every(id => AVOIDS.includes(id))).toBe(true);
  });
  it('shows every food and dish in exactly one category with an icon that exists', () => {
    const ids = CATEGORIES.flatMap(category => category.ids);
    expect([...ids].sort()).toEqual([...Object.keys(FOODS), ...Object.keys(DISHES)].sort());
    const glyphs = JSON.parse(readFileSync('node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json', 'utf8'));
    for (const id of ids) expect(glyphs[iconOf(id)], id).toBeDefined();
  });
  it('swaps one meal and leaves the others alone', () => {
    const w = person(), before = dayMenu(w, TODAY), after = dayMenu(swapMeal(w, TODAY, 'Öğle'), TODAY);
    expect(after[1].meal.id).not.toBe(before[1].meal.id);
    expect([0, 2, 3].map(index => after[index].meal.id)).toEqual([0, 2, 3].map(index => before[index].meal.id));
  });
});

describe('records', () => {
  it('keeps one weight per day and drops old daily logs', () => {
    expect(logWeight(logWeight(person(), TODAY, 70), TODAY, 69.5).weights).toEqual([{ date: TODAY, kg: 69.5 }]);
    const old = editDay(person(), '2026-01-01', day => ({ ...day, water: 3 }));
    expect(Object.keys(editDay(old, TODAY, day => ({ ...day, water: 1 })).days)).toEqual([TODAY]);
    expect(dayLog(person(), TODAY)).toEqual({ entries: [], water: 0, habits: [] });
  });
  it('survives backup and rejects damaged values', () => {
    const wellness = editDay(person(), TODAY, day => ({ ...day, water: 2, entries: [{ id: 'a', name: 'Elma', kcal: 94, protein: 1, carbs: 25, fat: 0 }] }));
    const data = { ...emptyData(), wellness };
    expect(parseBackup(createBackup(data))).toEqual(data);
    expect(() => readStored(JSON.stringify({ ...data, wellness: { ...wellness, activity: 9 } }))).toThrow();
  });
});
