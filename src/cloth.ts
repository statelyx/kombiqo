// A small cloth simulation: a grid of points that hangs from a hook, keeps its cut and swings.
export type Vec = { x: number; y: number; z: number };
export const COLS = 11, ROWS = 13;
const COUNT = COLS * ROWS, STEP = 1 / 90;
export type Shape = { width: number; height: number; top: number; stiff: boolean };
// How far any point may leave its cut while swinging, and while a finger pulls it. Clothes sway; they never crumple.
const SWAY = .05, PULL = .2;
// Where a finger holds the cloth (grid position 0–1) and how far it has pulled it.
export type Grab = { u: number; v: number; pull: Vec };

// Flat arrays, because the phone's JavaScript engine interprets this loop thousands of times a frame.
const ENDS: number[] = [], KINDS: number[] = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) [[1, 0], [0, 1], [1, 1], [-1, 1]].forEach(([dc, dr], kind) => {
  if (c + dc >= 0 && c + dc < COLS && r + dr < ROWS) { ENDS.push((r * COLS + c) * 3, ((r + dr) * COLS + c + dc) * 3); KINDS.push(kind); }
});
const FROM = Int16Array.from(ENDS.filter((_, i) => i % 2 === 0)), TO = Int16Array.from(ENDS.filter((_, i) => i % 2)), KIND = Uint8Array.from(KINDS);

export class Cloth {
  readonly position = new Float32Array(COUNT * 3);
  readonly normal = new Float32Array(COUNT * 3);
  private previous = new Float32Array(COUNT * 3);
  private rest = new Float32Array(COUNT * 3);
  private placed = false;
  private clock = 0;
  // Rope dip and swing of the hanger. Both spring back.
  readonly dip: Vec = { x: 0, y: 0, z: 0 };
  private dipSpeed: Vec = { x: 0, y: 0, z: 0 };
  roll = 0;
  private rollSpeed = 0;
  private lastHook?: Vec;
  private hookSpeed = 0;
  private lastYaw = 0;

  constructor(readonly shape: Shape) {}

  // Moves the cloth forward and returns how fast its liveliest point still moves.
  update(seconds: number, hook: Vec, yaw: number, scale: number, grab?: Grab, calm = false): number {
    if (!this.placed) { this.place(hook, yaw, scale); this.placed = true; this.lastYaw = yaw; }
    this.turn(hook, (yaw - this.lastYaw) * .82); this.lastYaw = yaw;
    this.clock = Math.min(this.clock + seconds, .05);
    let speed = 0;
    // The hanger glides between two frames. Moving it in one jump would throw the cloth forward.
    const steps = Math.floor(this.clock / STEP + 1e-6), from = this.lastHook ?? hook;
    for (let i = 1; i <= steps; i++) {
      const part = i / steps, at = { x: from.x + (hook.x - from.x) * part, y: from.y + (hook.y - from.y) * part, z: from.z + (hook.z - from.z) * part };
      speed = Math.max(speed, this.step(at, yaw, scale, grab, calm));
    }
    this.clock = Math.max(0, this.clock - steps * STEP);
    this.shade();
    return speed;
  }
  private target(hook: Vec, yaw: number, scale: number) {
    const { width, height, top } = this.shape, cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(this.roll), sr = Math.sin(this.roll);
    for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i += 3) {
      const x = (c / (COLS - 1) - .5) * width * scale, y = (top - r / (ROWS - 1) * height) * scale;
      const turned = x * cr - y * sr;
      this.rest[i] = hook.x + this.dip.x + turned * cy;
      this.rest[i + 1] = hook.y + this.dip.y + x * sr + y * cr;
      this.rest[i + 2] = hook.z + this.dip.z - turned * sy;
    }
  }
  // Turning carries most of the cloth along; the rest trails. Otherwise a half turn wrings it to a point.
  private turn(hook: Vec, angle: number) {
    if (Math.abs(angle) < 1e-5) return;
    const c = Math.cos(angle), s = Math.sin(angle);
    for (const points of [this.position, this.previous]) for (let i = 0; i < points.length; i += 3) {
      const x = points[i] - hook.x, z = points[i + 2] - hook.z;
      points[i] = hook.x + x * c + z * s; points[i + 2] = hook.z + z * c - x * s;
    }
  }
  private place(hook: Vec, yaw: number, scale: number) {
    this.target(hook, yaw, scale); this.position.set(this.rest); this.previous.set(this.rest); this.lastHook = { ...hook };
  }
  private step(hook: Vec, yaw: number, scale: number, grab: Grab | undefined, calm: boolean): number {
    const { position: p, previous: q, rest, shape } = this;
    const drag = calm ? .8 : .95;
    for (const axis of ['x', 'y', 'z'] as const) {
      const pull = grab ? Math.max(-.1, Math.min(.1, grab.pull[axis] * .18)) : 0;
      this.dipSpeed[axis] = (this.dipSpeed[axis] + (pull - this.dip[axis]) * 190 * STEP) * (calm ? .7 : .93);
      this.dip[axis] += this.dipSpeed[axis] * STEP;
    }
    const last = this.lastHook ?? hook, speedX = (hook.x - last.x) / STEP, kick = Math.max(-40, Math.min(40, (speedX - this.hookSpeed) / STEP));
    this.hookSpeed = speedX; this.lastHook = { ...hook };
    const lean = grab ? Math.max(-.12, Math.min(.12, grab.pull.x * .2)) : 0;
    this.rollSpeed = (this.rollSpeed + ((lean - this.roll) * 60 - kick * .06) * STEP) * (calm ? .7 : .95);
    this.roll = shape.stiff && !grab ? 0 : Math.max(-.12, Math.min(.12, this.roll + this.rollSpeed * STEP));
    this.target(hook, yaw, scale);

    let fastest = 0;
    for (let r = 0, i = 0; r < ROWS; r++) {
      const v = r / (ROWS - 1), hold = shape.stiff ? .4 : v < .02 ? .8 : .12 * Math.pow(1 - v, 2) + .02;
      for (let c = 0; c < COLS; c++, i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        let nx = x + (x - q[i]) * drag + (rest[i] - x) * hold, ny = y + (y - q[i + 1]) * drag + (rest[i + 1] - y) * hold, nz = z + (z - q[i + 2]) * drag + (rest[i + 2] - z) * hold;
        if (grab) {
          const du = (c / (COLS - 1) - grab.u) * shape.width, dv = (v - grab.v) * shape.height, ease = Math.exp(-(du * du + dv * dv) / .05) * .5;
          nx += (rest[i] + grab.pull.x - nx) * ease; ny += (rest[i + 1] + grab.pull.y - ny) * ease; nz += (rest[i + 2] + grab.pull.z - nz) * ease;
        }
        q[i] = x; q[i + 1] = y; q[i + 2] = z; p[i] = nx; p[i + 1] = ny; p[i + 2] = nz;
        fastest = Math.max(fastest, Math.abs(nx - x), Math.abs(ny - y), Math.abs(nz - z));
      }
    }
    // The fabric barely stretches: pull neighbours back to their cut distance.
    const w = shape.width * scale / (COLS - 1), h = shape.height * scale / (ROWS - 1), cross = Math.hypot(w, h);
    if (shape.stiff) { this.keep(scale, 0); return fastest / STEP; }
    const top = COLS * 3, links = KIND.length;
    for (let pass = 0; pass < 2; pass++) for (let link = 0; link < links; link++) {
      const i = FROM[link], j = TO[link], kind = KIND[link], x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2];
      const length = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const fix = kind === 0 ? (length - w) / length * .42 : kind === 1 ? (length - h) / length * .42 : (length - cross) / length * .18;
      const upper = i < top ? fix * .1 : fix * .5, lower = fix - upper, dx = x * upper, dy = y * upper, dz = z * upper, ex = x * lower, ey = y * lower, ez = z * lower;
      p[i] += dx; p[i + 1] += dy; p[i + 2] += dz; p[j] -= ex; p[j + 1] -= ey; p[j + 2] -= ez;
    }
    this.keep(scale, grab ? PULL : SWAY);
    return fastest / STEP;
  }
  // The hem may move furthest, the shoulders hardly at all.
  private keep(scale: number, reach: number) {
    const { position: p, rest } = this;
    for (let r = 0, i = 0; r < ROWS; r++) {
      const far = scale * (.004 + reach * r / (ROWS - 1));
      for (let c = 0; c < COLS; c++, i += 3) {
        const x = p[i] - rest[i], y = p[i + 1] - rest[i + 1], z = p[i + 2] - rest[i + 2], length = Math.sqrt(x * x + y * y + z * z);
        if (length > far) { const k = far / length; p[i] = rest[i] + x * k; p[i + 1] = rest[i + 1] + y * k; p[i + 2] = rest[i + 2] + z * k; }
      }
    }
  }
  private shade() {
    const { position: p, normal: n } = this;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = (r * COLS + c) * 3, l = (r * COLS + Math.max(0, c - 1)) * 3, e = (r * COLS + Math.min(COLS - 1, c + 1)) * 3, t = (Math.max(0, r - 1) * COLS + c) * 3, b = (Math.min(ROWS - 1, r + 1) * COLS + c) * 3;
      const ax = p[e] - p[l], ay = p[e + 1] - p[l + 1], az = p[e + 2] - p[l + 2], bx = p[t] - p[b], by = p[t + 1] - p[b + 1], bz = p[t + 2] - p[b + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, length = Math.hypot(x, y, z) || 1;
      n[i] = x / length; n[i + 1] = y / length; n[i + 2] = z / length;
    }
  }
}
