import { expect, it, vi } from 'vitest';
vi.mock('../src/stage-art', () => ({ stands: () => false, isFramed: () => false, hangFor: () => ({ shape: { width: 1, height: 1, top: 0, stiff: true }, strings: [] }), loadSmall: async () => undefined, loadTexture: async () => ({ texture: {}, aspect: 1, drawn: true }) }));
import { DEMO_ITEMS } from '../src/domain';
import { StageEngine } from '../src/stage-engine';

// A graphics chip that accepts everything and draws nothing.
const gl: any = new Proxy({ drawingBufferWidth: 800, drawingBufferHeight: 1000 }, { get: (known: any, name) => known[name] ?? (/^[A-Z_0-9]+$/.test(String(name)) ? 1 : () => ({})) });
const stage: any = { shade: '#000000', line: '#C0A060', hanger: '#C0A060', wall: '#FFFFFF', glow: 1 };
const items = DEMO_ITEMS.slice(0, 10);
function rack(at: number) { const engine = new StageEngine(gl, 'rack', stage); engine.setItems(items, at); for (let i = 0; i < 30; i++) engine.frame(1 / 60); return engine; }

it('keeps the piece in front in its place when others join, leave or change before it', () => {
  const engine = rack(6), shifts: number[] = []; engine.onShift = by => shifts.push(by);
  const joined = [...items.slice(0, 3), { ...items[0], id: 'new' }, ...items.slice(3)];
  expect(engine.setItems(joined)).toBe(7);
  expect(engine.scroll).toBeCloseTo(7, 6); expect(engine.goal).toBe(7); expect(shifts).toEqual([1]);
  engine.setItems(joined.map((item, i) => i === 7 ? { ...item, name: 'x' } : item)); expect(engine.scroll).toBeCloseTo(7, 6);
  engine.setItems(items); expect(engine.scroll).toBeCloseTo(6, 6);
  engine.setItems(items.filter((_, i) => i !== 6)); expect(engine.goal).toBe(6);
});
it('opens on the piece it is told to, without running along the rail', () => {
  const engine = rack(5), seen: number[] = []; engine.onIndex = index => seen.push(index);
  engine.put(2); for (let i = 0; i < 30; i++) engine.frame(1 / 60);
  expect(seen).toEqual([2]); expect(engine.scroll).toBe(2);
  expect(rack(5).scroll).toBe(5);
});
it('comes to rest, so a still wardrobe costs nothing', async () => {
  const engine = rack(3); let moving = true;
  for (let i = 0; i < 600 && moving; i++) { await Promise.resolve(); moving = engine.frame(1 / 60); }
  expect(moving).toBe(false);
});
