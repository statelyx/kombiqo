import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Glide, landing } from '../src/glide';

function coast(from: number, speed: number, last = 34) {
  const glide = new Glide(); glide.put(from); glide.dragging = true; glide.release(speed); glide.goal = landing(from, speed, last);
  const path = [glide.scroll]; while (glide.busy && path.length < 600) { glide.step(1 / 120); path.push(glide.scroll); }
  return { glide, path };
}
describe('the row of clothes', () => {
  it('moves one way after a swipe and never runs back', () => {
    for (const speed of [-14, -6, -2, 2, 6, 14]) for (const from of [7.2, 7.45, 7.8]) {
      const { path, glide } = coast(from, speed), way = Math.sign(speed);
      if ((glide.goal - from) * way > 0) for (let i = 1; i < path.length; i++) expect((path[i] - path[i - 1]) * way).toBeGreaterThanOrEqual(-1e-9);
      expect(path.length).toBeLessThan(260);
      expect((glide.goal - from) * way).toBeGreaterThan(-.21);
    }
  });
  it('goes one piece on for a normal swipe and at most three for a quick one', () => {
    expect(landing(7.4, 4, 34)).toBe(8); expect(landing(7.4, -4, 34)).toBe(7); expect(landing(7.3, 0, 34)).toBe(7);
    expect(landing(7.4, 40, 34)).toBe(10); expect(landing(33.8, 14, 34)).toBe(34); expect(landing(.2, -14, 34)).toBe(0);
  });
  it('stays under the finger and in its place when pieces join before it', () => {
    const glide = new Glide(); glide.put(6); glide.drag(6.4); for (let i = 0; i < 60; i++) glide.step(1 / 60);
    glide.shift(1); glide.step(1 / 60);
    expect(glide.scroll).toBeCloseTo(7.4, 3);
  });
});
it('every sample picture has its small copy (scripts/small-pictures.py)', () => {
  const names = (file: string) => [...readFileSync(`src/${file}.ts`, 'utf8').matchAll(/^ {2}'([\w-]+)': require/gm)].map(match => match[1]).sort();
  expect(names('small-pictures')).toEqual(names('starters'));
});
