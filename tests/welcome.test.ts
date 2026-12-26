import { describe, expect, it } from 'vitest';
import { AppData, createBackup, emptyData, parseBackup } from '../src/domain';
import { DAY, DAY_REST, introLine, PAGES, PLATE, PLATE_REST } from '../src/intro-line';
import { applyAnswers, bodyOf, withBody, withWellness } from '../src/welcome-data';
import { Wellness } from '../src/wellness';

const today = '2099-12-26', body = { height: 168, kg: 61.5 };
const plan: Wellness = { height: 170, age: 30, sex: 'Kadın', activity: 1, goal: 'ince', target: 55, pace: .25, diet: 'Her şeyi yerim', avoid: [], care: false, startWeight: 65, weights: [{ date: '2099-12-01', kg: 64 }], days: {} };
const answers = { name: 'Ada', gender: 'Kadın', body, directions: ['old-money'], city: 'İzmir' };

describe('the welcome answers', () => {
  it('reach the profile, the suggestions and Dengem', () => {
    const data = applyAnswers({ ...emptyData(), design: 'Klasik' }, answers, today);
    expect(data.profile).toMatchObject({ name: 'Ada', gender: 'Kadın', collections: ['Kadın'], body });
    expect(data.preferences).toMatchObject({ directions: ['old-money'], styles: ['Klasik'] });
    expect(data.weatherCity).toBe('İzmir');
    expect(bodyOf(data)).toEqual(body);
    expect(parseBackup(createBackup(data)).profile?.body).toEqual(body);
  });
  it('may all be left open', () => {
    const data = applyAnswers(emptyData(), { name: '', directions: [] }, today);
    expect(data.profile).toMatchObject({ name: '', gender: 'Belirtmek istemiyorum', collections: [] });
    expect(bodyOf(data)).toBeUndefined();
  });
  it('keep what someone set up before', () => {
    const before: AppData = { ...emptyData(), wellness: plan, weatherCity: 'Ankara', profile: { name: 'Ada', gender: 'Kadın', brands: ['Mavi'], collections: ['Kadın', 'Unisex'], occasions: ['İş'] } };
    const data = applyAnswers(before, { ...answers, city: undefined, body: { height: 170, kg: 64 } }, today);
    expect(data).toEqual({ ...before, preferences: { ...before.preferences, directions: ['old-money'] } });
  });
});
describe('news and weather of where the person is', () => {
  const base = { name: '', directions: [] };
  it('switches on only what was wanted and allowed', () => {
    expect(applyAnswers(emptyData(), { ...base, here: true, city: 'Kadıköy', calls: { morning: true, evening: false } }, today)).toMatchObject({ morning: '08:30', reminderHour: undefined, weatherHere: true, weatherCity: 'Kadıköy' });
    expect(applyAnswers(emptyData(), { ...base, calls: { morning: false, evening: true } }, today)).toMatchObject({ morning: '', reminderHour: 21 });
  });
  it('keeps chosen hours, and everything when the phone said no', () => {
    const before = { ...emptyData(), morning: '07:15', reminderHour: 20 };
    expect(applyAnswers(before, { ...base, calls: { morning: true, evening: true } }, today)).toMatchObject({ morning: '07:15', reminderHour: 20 });
    expect(applyAnswers(before, base, today)).toMatchObject({ morning: '07:15', reminderHour: 20 });
  });
});
describe('height and weight have one home', () => {
  const data: AppData = { ...emptyData(), profile: { name: '', gender: 'Kadın', brands: [], body } };
  it('moves to Dengem with the plan and leaves with its records', () => {
    const planned = withWellness(data, plan);
    expect(planned.profile?.body).toBeUndefined();
    expect(bodyOf(planned)).toEqual({ height: 170, kg: 64 });
    expect(bodyOf(withWellness(planned, undefined))).toBeUndefined();
  });
  it('logs a new weight and keeps the target healthy for a corrected height', () => {
    const next = withBody({ ...data, wellness: plan }, { height: 180, kg: 63 }, today).wellness!;
    expect(next.weights[next.weights.length - 1]).toEqual({ date: today, kg: 63 });
    expect(next.target! / 1.8 ** 2).toBeGreaterThanOrEqual(18.5);
  });
  it('refuses a damaged backup', () => { expect(() => parseBackup(JSON.stringify({ ...data, profile: { ...data.profile, body: { height: 'x', kg: 60 } } }))).toThrow(); });
});
describe.each([[320, 72, 300], [375, 72, 390], [393, 111, 528], [440, 114, 620]])('the line on a %i pt wide screen', (width, top, bottom) => {
  const line = introLine({ width, top, bottom });
  it('never breaks and stays inside its scene', () => {
    line.points.slice(1).forEach((point, i) => expect(Math.hypot(point.x - line.points[i].x, point.y - line.points[i].y)).toBeLessThan(12));
    line.points.forEach(point => { expect(point.y).toBeGreaterThan(top - 4); expect(point.y).toBeLessThan(bottom); });
  });
  it('keeps the light on the screen on every page', () => { for (let page = 0; page < PAGES; page++) { const { x, y } = line.light(page); expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(width); expect(y).toBeGreaterThan(top - 4); } });
  it('lights the strokes of both circles in order', () => { for (const [page, rest] of [[PLATE, PLATE_REST], [DAY, DAY_REST]] as const) { const times = [0, 90, 180, rest, 350].map(degrees => line.passes(page, degrees)); expect([...times].sort((a, b) => a - b)).toEqual(times); expect(line.passes(page, rest)).toBeCloseTo(page, 5); } });
});
