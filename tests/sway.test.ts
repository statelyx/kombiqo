import { describe, expect, it } from 'vitest';
import { Sway } from '../src/sway';

// The rail moves three pieces along and stops, drawn at the given number of frames a second.
function ride(rate: number) {
  const sway = new Sway(), path: number[] = []; let lively = 1;
  for (let i = 0; i <= rate * 4; i++) { const t = Math.min(1, i / rate / .6); lively = sway.update(1 / rate, { x: -3 * t * t * (3 - 2 * t), y: 0, z: 0 }); path.push(sway.hem); }
  return { path, lively, sway };
}
describe('clothes on the rail', () => {
  it('trail behind, stay close to their cut and come to rest', () => {
    const { path, lively, sway } = ride(60);
    expect(Math.max(...path)).toBeGreaterThan(.02); expect(Math.max(...path.map(Math.abs))).toBeLessThan(.08);
    expect(lively).toBeLessThan(.002); expect(sway.roll).toBeCloseTo(0, 3);
  });
  it('move the same way on a 60 Hz and on a 120 Hz screen, without jumps between frames', () => {
    const slow = ride(60).path, fast = ride(120).path;
    slow.forEach((value, i) => expect(Math.abs(value - fast[i * 2])).toBeLessThan(.006));
    for (let i = 1; i < fast.length; i++) expect(Math.abs(fast[i] - fast[i - 1])).toBeLessThan(.006);
  });
  it('hang still when the person asked for less motion', () => {
    const sway = new Sway(); for (let i = 0; i < 30; i++) sway.update(1 / 60, { x: i * .2, y: 0, z: 0 }, true);
    expect(sway.hem).toBe(0); expect(sway.roll).toBe(0);
  });
});
