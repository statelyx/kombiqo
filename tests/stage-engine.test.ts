import { expect, it, vi } from 'vitest';
vi.mock('../src/stage-art', () => ({ stands: (item: any) => item.category === 'Ayakkabılar', isFramed: () => false, hangFor: () => ({ shape: { width: 1, height: 1, top: 0, stiff: true }, strings: [] }), loadTag: async () => ({ texture: {}, aspect: .625, drawn: false }), loadSmall: async (_gl: any, item: any) => item.category === 'Ayakkabılar' ? { texture: {}, aspect: 1, drawn: false } : undefined, loadTexture: async (_gl: any, item: any) => ({ texture: {}, aspect: 1, drawn: item.category !== 'Ayakkabılar' }) }));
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

it('goes on drawing after the bodies of far shoes have been put away', async () => {
  // Like the real chip: nothing is drawn while an open channel belongs to a deleted buffer.
  let bound: any; const open = new Map<number, any>(), gone = new Set<any>(), names = new Map<string, number>(); let drawn = 0, refused = 0, asked = 0;
  const draw = () => { drawn++; if ([...open.values()].some(buffer => gone.has(buffer))) refused++; };
  const chip: any = new Proxy({
    drawingBufferWidth: 800, drawingBufferHeight: 1000, bindBuffer: (kind: any, buffer: any) => { if (kind === 'ARRAY') bound = buffer; }, ARRAY_BUFFER: 'ARRAY',
    getAttribLocation: (_: any, name: string) => (asked++, { position: 0, uv: name === 'uv' ? 1 : 0, normal: 2 } as Record<string, number>)[name] ?? 0,
    enableVertexAttribArray: (at: number) => open.set(at, bound), vertexAttribPointer: (at: number) => open.set(at, bound), disableVertexAttribArray: (at: number) => open.delete(at),
    deleteBuffer: (buffer: any) => gone.add(buffer), createBuffer: () => ({}), drawArrays: draw, drawElements: draw, checkFramebufferStatus: () => 1,
    readPixels: (_x: any, _y: any, w: number, h: number, _f: any, _t: any, pixels: Uint8Array) => { for (let y = h >> 2; y < h * 3 >> 2; y++) for (let x = w >> 2; x < w * 3 >> 2; x++) pixels[(y * w + x) * 4] = 255; },
  }, { get: (known: any, name) => known[name] ?? (/^[A-Z_0-9]+$/.test(String(name)) ? 1 : () => ({})) });
  const shoe = DEMO_ITEMS.find(item => item.category === 'Ayakkabılar')!, row = [...Array.from({ length: 14 }, (_, i) => ({ ...items[0], id: `top${i}` })), { ...shoe, id: 'shoe' }];
  const engine = new StageEngine(chip, 'rack', stage); engine.setItems(row, 14);
  const run = async (frames: number) => { for (let i = 0; i < frames; i++) { engine.frame(1 / 60); await new Promise(done => setTimeout(done, 0)); } };
  await run(80); expect(engine.solid(14)).toBe(true);
  engine.put(0); await run(20);
  // Each of these questions makes the phone wait for its graphics chip, so a moving row asks none.
  asked = 0; await run(20); expect(asked).toBe(0);
  expect(gone.size).toBeGreaterThan(1); expect(drawn).toBeGreaterThan(0); expect(refused).toBe(0);
});
