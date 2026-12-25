import { describe, expect, it } from 'vitest';
import { AVOIDS, avoidedIn } from '../src/avoid';
import { FOODS, SLOTS } from '../src/foods';
import { MINUTES, PLACES, Routine, burned, freeTimes, validateRoutine, weekSessions } from '../src/moves';
import { LIKES, Table, ingredients, isPlanned, ownMeals } from '../src/table';
import { Goal, Wellness, dayMenu, isWellness, mealFits, movesCounted, nutrition, swapMeal, targets, toggleMeal, total, usualDay, weekBurn, weekFrom, weeksTo, workoutOn } from '../src/wellness';

const TODAY = '2026-12-25';
const usual: Table['usual'] = { 'Kahvaltı': [{ id: 'menemen', grams: 269 }, { id: 'beyazEkmek', grams: 50 }, { id: 'cay', grams: 200 }], 'Öğle': [{ id: 'kuruFasulye', grams: 254 }, { id: 'pilav', grams: 180 }], 'Akşam': [{ id: 'kofte', grams: 127 }, { id: 'baklava', grams: 100 }], 'Ara öğün': [{ id: 'kola', grams: 330 }] };
const routine: Routine = { workDays: [0, 1, 2, 3, 4], from: '09:00', to: '18:00', trainDays: [0, 2, 5], workTime: '18:45', offTime: '11:00', minutes: 20, place: 'Evde' };
const person = (extra: Partial<Wellness> = {}): Wellness => ({ height: 170, age: 30, sex: 'Kadın', activity: 1, goal: 'koru', pace: .5, diet: 'Her şeyi yerim', avoid: [], care: false, startWeight: 70, weights: [], days: {}, ...extra });

describe('menu from the person\'s table', () => {
  it('puts their own meals in the week and still meets the calorie target', () => {
    for (const [goal, activity, kg] of [['ince', 0, 70], ['koru', 1, 70], ['kas', 3, 80]] as [Goal, number, number][]) {
      const w = person({ goal, activity, startWeight: kg, target: goal === 'ince' ? 62 : 84, height: goal === 'kas' ? 185 : 170, table: { usual, likes: [] } });
      const week = weekFrom(TODAY).map(date => dayMenu(w, date));
      expect(week.flat().filter(entry => entry.meal.own).length).toBeGreaterThanOrEqual(7);
      for (const menu of week) expect(Math.abs(total(menu.map(entry => entry.nutrition)).kcal / targets(w).kcal - 1), menu.map(entry => entry.meal.name).join(' | ')).toBeLessThan(.12);
    }
  });
  it('treats a food written twice as one', () => {
    const [meal] = ownMeals('Akşam', { usual: { 'Akşam': [{ id: 'pilav', grams: 180 }, { id: 'kofte', grams: 100 }, { id: 'pilav', grams: 90 }] }, likes: [] }, () => true);
    expect(meal.parts).toEqual([['pilav', 270], ['kofte', 100]]);
  });
  it('never plans sweets, fizzy drinks or anything excluded', () => {
    const w = person({ table: { usual, likes: [] } });
    const ids = weekFrom(TODAY).flatMap(date => dayMenu(w, date).flatMap(entry => entry.parts.map(part => part.food)));
    expect(ids.every(isPlanned)).toBe(true);
    expect(ownMeals('Ara öğün', w.table, () => true)).toEqual([]);
    for (const id of AVOIDS) { const strict = person({ avoid: [id], table: { usual, likes: [] } }); for (const date of weekFrom(TODAY)) expect(avoidedIn(dayMenu(strict, date).flatMap(entry => entry.parts.flatMap(part => ingredients(part.food, 1).map(raw => raw.food))), [id]), id).toEqual([]); }
    expect(ownMeals('Akşam', { usual, likes: [] }, meal => mealFits(meal, { diet: 'Vegan', avoid: [] }))).toEqual([]);
  });
  it('prefers recipes made of liked foods', () => {
    const likes = ['yumurta', 'mercimek', 'nohut', 'fasulye', 'pirinc', 'bulgur', 'elma', 'badem', 'patates', 'ispanak'];
    const count = (w: Wellness) => weekFrom(TODAY).flatMap(date => dayMenu(w, date)).flatMap(entry => entry.parts).filter(part => likes.includes(part.food)).length;
    expect(count(person({ table: { usual: {}, likes } }))).toBeGreaterThan(count(person()));
    for (const [, ids] of LIKES) for (const id of ids) expect(FOODS[id], id).toBeDefined();
  });
  it('shows dishes as estimates, keeps the spread when eaten and lets them be swapped', () => {
    const w = person({ table: { usual, likes: [] } }), date = weekFrom(TODAY).find(day => dayMenu(w, day)[1].meal.own)!, lunch = dayMenu(w, date)[1];
    expect(lunch.nutrition.spread).toBeGreaterThan(0);
    expect(toggleMeal(w, date, lunch).days[date].entries[0].spread).toBe(lunch.nutrition.spread);
    expect(dayMenu(swapMeal(w, date, 'Öğle'), date)[1].meal.id).not.toBe(lunch.meal.id);
    expect(usualDay(w)!.slots).toBe(4);
    expect(nutrition([{ food: 'kuruFasulye', grams: 254 }]).kcal).toBeCloseTo(nutrition(ingredients('kuruFasulye', 254)).kcal);
  });
});

describe('workouts in free hours', () => {
  it('suggests moments outside work and refuses a clash', () => {
    expect(freeTimes(routine).map(option => option.time)).toEqual(['07:30', '12:30', '18:45']);
    for (const minutes of MINUTES) for (const [from, to] of [['09:00', '18:00'], ['07:00', '15:30'], ['22:00', '06:00'], ['16:00', '00:00']]) for (const { time } of freeTimes({ from, to, minutes })) expect(validateRoutine({ ...routine, from, to, minutes, workTime: time }), `${from} ${to} ${time}`).toBe('');
    expect(validateRoutine({ ...routine, workTime: '15:00' })).not.toBe('');
    expect(validateRoutine({ ...routine, workTime: '08:50' })).not.toBe('');
    expect(validateRoutine({ ...routine, workTime: '15:00', trainDays: [5, 6] })).toBe('');
    expect(validateRoutine({ ...routine, trainDays: [] })).not.toBe('');
  });
  it('fills exactly the minutes given', () => {
    for (const place of PLACES) for (const minutes of MINUTES) for (const goal of ['ince', 'fit', 'kas', 'koru'] as Goal[]) for (const session of weekSessions(goal, { ...routine, place, minutes, trainDays: [0, 1, 2, 3, 4, 5] })) {
      if (!session) continue;
      const rounds = session.moves.filter(move => move.amount.includes('tur')), sum = session.moves.reduce((all, move) => all + (move.amount.includes('dk') ? Number(move.amount.replace(/[^\d,]/g, '').replace(',', '.')) : 0), 0) + rounds.length * Number(rounds[0]?.amount.split(' ')[0] ?? 0);
      expect(Math.abs(sum - minutes), `${session.title} ${place} ${sum}`).toBeLessThan(.3);
      expect(new Set(session.moves.map(move => move.name)).size).toBe(session.moves.length);
    }
  });
  it('counts only energy above resting and shortens the way a little, as a range', () => {
    const w = person({ goal: 'ince', target: 62, routine }), [low, high] = burned({ met: [3, 5], minutes: 30 }, 70);
    expect([low, high]).toEqual([70, 140]);
    const alone = weeksTo(w, 62, false)!, both = weeksTo(w, 62, true)!;
    expect(both[0]).toBeLessThanOrEqual(alone[0]); expect(both[1]).toBeLessThanOrEqual(alone[1]); expect(both[1]).toBeGreaterThan(both[0]);
    // Even the fast end stays under one kilogram a week.
    expect(8 / both[0]).toBeLessThan(1);
    const sporty = { ...w, activity: 2 };
    expect(movesCounted(sporty)).toBe(true); expect(weeksTo(sporty, 62, true)).toEqual(weeksTo(sporty, 62, false));
    expect(weekBurn(w)[0]).toBeGreaterThan(0);
    expect(workoutOn(w, '2026-12-28').session?.time).toBe('18:45'); expect(workoutOn(w, '2026-12-26').session?.time).toBe('11:00'); expect(workoutOn(w, TODAY).rest).toBe(true);
  });
  it('accepts records with and without the new answers and rejects damaged ones', () => {
    expect(isWellness(person())).toBe(true);
    const w = person({ table: { usual, likes: ['yumurta'] }, routine }); expect(isWellness(JSON.parse(JSON.stringify(w)))).toBe(true);
    expect(isWellness({ ...w, routine: { ...routine, from: '25:00' } })).toBe(false);
    expect(isWellness({ ...w, table: { usual: { 'Öğle': [{ id: 'toString', grams: 5 }] }, likes: [] } })).toBe(false);
    expect(SLOTS.length).toBe(4);
  });
});
