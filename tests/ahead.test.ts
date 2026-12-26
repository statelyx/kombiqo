import { describe, expect, it } from 'vitest';
import { ahead, attempt, remembered } from '../src/ahead';
import { DEFAULT_PREFERENCES, DEMO_ITEMS, Garment } from '../src/domain';
import { recommend } from '../src/stylist';

const pause = (ms: number) => { const until = performance.now() + ms; while (performance.now() < until); };
describe('work done between frames', () => {
  it('leaves room for others and keeps the result', async () => {
    let steps = 0, turns = 0, over = false;
    const work = () => remembered('uzun', function* () { for (let i = 0; i < 30; i++) { pause(2); steps++; yield; } return 42; });
    expect('missing' in attempt(work)).toBe(true);
    const beat = () => { turns++; if (!over) setTimeout(beat, 0); }; beat();
    expect(await ahead(work)).toEqual({ value: 42 }); over = true;
    expect(turns).toBeGreaterThan(3);
    expect(work()).toBe(42); expect(steps).toBe(30);
  });
  it('stops when nobody waits, and goes on from there when asked again', async () => {
    let steps = 0, needed = true;
    const work = () => remembered('yarım', function* () { for (let i = 0; i < 20; i++) { pause(2); steps++; if (steps === 6) needed = false; yield; } return 'tamam'; });
    expect(await ahead(work, () => !needed)).toBeUndefined();
    expect(steps).toBeLessThan(20);
    expect(work()).toBe('tamam'); expect(steps).toBe(20);
  });
  it('gives the same outfits in portions as at once', async () => {
    const ask = (items: Garment[]) => recommend(items, DEFAULT_PREFERENCES, 'Günlük', [], [], [], [], { weather: { temperature: 9 } });
    const later = await ahead(() => ask(DEMO_ITEMS));
    // A mark that changes no suggestion makes it a new question with the same answer.
    expect(ask(DEMO_ITEMS.map(item => ({ ...item, collection: 'Unisex' })))).toEqual(later!.value);
  });
  it('thinks again when a piece changes, not when it is only worn or photographed', () => {
    const ask = (items: Garment[]) => attempt(() => recommend(items, DEFAULT_PREFERENCES, 'İş', [], [], [], [], { weather: { temperature: 15 } }));
    recommend(DEMO_ITEMS, DEFAULT_PREFERENCES, 'İş', [], [], [], [], { weather: { temperature: 15 } });
    expect('value' in ask(DEMO_ITEMS.map(item => ({ ...item, lastWorn: '2026-12-26', wearCount: 3 })))).toBe(true);
    expect('missing' in ask(DEMO_ITEMS.map((item, i) => i ? item : { ...item, laundry: true }))).toBe(true);
    expect('missing' in ask(DEMO_ITEMS.map((item, i) => i ? item : { ...item, colorName: 'Bordo' }))).toBe(true);
  });
});
