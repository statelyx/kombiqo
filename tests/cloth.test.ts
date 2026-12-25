import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { OS: 'ios' }, Image: {} }));
vi.mock('expo-asset', () => ({ Asset: {} }));
vi.mock('../src/photos', () => ({ photoUri: (uri: string) => uri }));
vi.mock('../src/stage-art', () => ({ hangFor: () => ({}), loadTexture: async () => ({}), stands: () => false, isFramed: () => false }));
import { COLS, Cloth, ROWS } from '../src/cloth';
import { eraseMask } from '../src/stage-engine';

const hook = { x: 0, y: 0, z: 0 }, shape = { width: 1, height: 1.2, top: -.15, stiff: false }, hem = ((ROWS - 1) * COLS + (COLS - 1) / 2) * 3;
const run = (cloth: Cloth, seconds: number, at = hook, grab?: Parameters<Cloth['update']>[4]) => { let speed = 0; for (let t = 0; t < seconds; t += 1 / 60) speed = cloth.update(1 / 60, at, 0, 1, grab); return speed; };
describe('cloth', () => {
  it('hangs straight and comes to rest after being pulled', () => {
    const cloth = new Cloth(shape);
    expect(run(cloth, 3)).toBeLessThan(.03);
    expect(cloth.position[hem + 1]).toBeCloseTo(-1.35, 1);
    run(cloth, 1, hook, { u: .5, v: .8, pull: { x: .4, y: -.3, z: .2 } });
    expect(cloth.position[hem]).toBeGreaterThan(.1);
    expect(cloth.dip.y).toBeLessThan(-.02);
    expect(run(cloth, 6)).toBeLessThan(.03);
    expect(cloth.position[hem]).toBeCloseTo(0, 1);
  });
  it('sways without losing its cut, however hard it is thrown about', () => {
    const cloth = new Cloth(shape);
    let x = 0;
    for (let i = 0; i < 240; i++) {
      x += Math.sin(i * .4) * .25; cloth.update(1 / 60, { x, y: 0, z: 0 }, 0, 1);
      const p = cloth.position, last = (ROWS - 1) * COLS * 3, side = (COLS - 1) * 3;
      expect(Math.abs(Math.hypot(p[last + side] - p[last], p[last + side + 1] - p[last + 1], p[last + side + 2] - p[last + 2]) - 1)).toBeLessThan(.12);
      expect(Math.abs(p[last] - p[0])).toBeLessThan(.25);
    }
  });
  it('trails behind a moving hanger and never leaves the numbers', () => {
    const cloth = new Cloth(shape); run(cloth, .5);
    for (let i = 1; i <= 2; i++) cloth.update(1 / 60, { x: i * .08, y: 0, z: 0 }, 0, 1);
    expect(cloth.position[hem]).toBeLessThan(.155);
    for (let i = 0; i < 200; i++) cloth.update(.2, { x: i % 2 ? 3 : -3, y: 0, z: 0 }, i, 1);
    expect(cloth.position.every(value => Math.abs(value) < 20)).toBe(true);
  });
});
it('erases and restores along brush strokes', () => {
  const mask = eraseMask([{ points: 'M 100 600 L 900 600', width: 100, restore: false }, { points: 'M 500 600', width: 60, restore: true }]);
  const at = (x: number, y: number) => mask[(y * 200 + x) * 4];
  expect(at(40, 120)).toBe(0); expect(at(100, 120)).toBe(255); expect(at(40, 60)).toBe(255);
});
