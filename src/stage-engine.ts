import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { COLS, Cloth, Grab, ROWS, Shape, Vec } from './cloth';
import { stirred } from './at-rest';
import type { BrushStroke, Garment } from './domain';
import { Glide } from './glide';
import { hangFor, isFramed, loadSmall, loadTag, loadTexture, Picture, stands } from './stage-art';
import { reliefFrom, reliefIndex, reliefMesh } from './relief';
import { Sway } from './sway';
import type { Theme } from './theme';

type GL = ExpoWebGLRenderingContext;
const EYE = 4;
const CLOTH_VERTEX = `attribute vec3 position; attribute vec3 normal; attribute vec2 uv; uniform vec4 view; varying vec3 n; varying vec2 t; varying vec3 at;
void main() { n = normal; t = uv; at = position; gl_Position = vec4(position.x * view.x * view.w, (position.y * view.w) * view.y, 0.0, (view.z - position.z) / view.z); }`;
// A piece on the rail: the same grid, but placed and bent by the graphics chip, so a row of clothes costs the phone almost nothing.
const HANG_VERTEX = `attribute vec2 uv; uniform vec4 view; uniform vec4 place; uniform vec4 turn; uniform vec4 cut; uniform float grow; varying vec3 n; varying vec2 t; varying vec3 at;
// turn: sine and cosine of the turn, then of the swing. cut: width, height, top, how far the hem trails
void main() {
  t = (uv - .5) * grow + .5; float v = clamp(t.y, 0.0, 1.0); vec2 p = vec2((t.x - .5) * cut.x, cut.z - t.y * cut.y);
  p = vec2(p.x * turn.w - p.y * turn.z + cut.w * v * v, p.x * turn.z + p.y * turn.w) * place.w;
  vec3 m = vec3(-cut.w * 1.6 * v, 0.0, 1.0); n = vec3(m.x * turn.y + m.z * turn.x, 0.0, m.z * turn.y - m.x * turn.x);
  at = place.xyz + vec3(p.x * turn.y, p.y, -p.x * turn.x);
  gl_Position = vec4(at.x * view.x * view.w, (at.y * view.w) * view.y, 0.0, (view.z - at.z) / view.z);
}`;
const CLOTH_PIXEL = `precision highp float; varying vec3 n; varying vec2 t; varying vec3 at;
uniform sampler2D art; uniform sampler2D erased; uniform vec3 color; uniform vec4 look; uniform vec4 fit; uniform vec2 show; uniform float lit;
// fit: brush box, aspect, keep the picture when seen from behind
// look: tint with color, fold strength, rounded card, use erased mask
// show: how far it has faded in, draw only its soft shadow on the wall
// lit: how much light falls on the piece
void main() {
  if (show.y > .5) {
    vec2 edge = smoothstep(vec2(-.07), vec2(.05), t) * smoothstep(vec2(-.07), vec2(.05), 1.0 - t);
    float dark = (texture2D(art, t, 4.6).a * .6 + texture2D(art, t, 3.4).a * .4) * edge.x * edge.y * .3 * show.x;
    gl_FragColor = vec4(color * dark, dark); return;
  }
  vec4 c = texture2D(art, t, -.5), wide = texture2D(art, t, 2.0);
  // Brings back the weave that scaling softens, and trims the dim rim a cut-out keeps.
  if (look.x < .5) c.rgb = clamp(c.rgb + (c.rgb - wide.rgb) * .28 * step(.985, wide.a), 0.0, 1.0);
  float alpha = look.x > .5 ? c.a : smoothstep(.1, .92, c.a);
  if (look.w > .5) alpha *= texture2D(erased, vec2(.5) + (t - .5) * fit.xy).r;
  if (look.z > .5) { vec2 size = vec2(fit.z, 1.0), d = abs(t - .5) * size - size * .5 + .05; alpha *= 1.0 - smoothstep(-.004, .004, length(max(d, 0.0)) - .05); }
  if (alpha < .01) discard;
  vec3 m = normalize(n); float back = 0.0;
  if (dot(m, vec3(-at.xy, 4.0 - at.z)) < 0.0) { m = -m; back = 1.0; }
  float drop = smoothstep(.12, 1.0, t.y);
  float wave = cos(t.x * 27.0 + sin(t.y * 5.0) * 1.3) * .6 + cos(t.x * 46.0 - t.y * 4.0) * .4;
  m = normalize(m + vec3(wave * look.y * drop, 0.0, 0.0));
  float light = dot(m, normalize(vec3(-.45, .55, .9)));
  float shade = .56 + .52 * max(light, 0.0) + .1 * pow(max(light, 0.0), 12.0);
  vec3 body = look.x > .5 ? c.rgb * mix(color, vec3(1.0), .04) * 1.06 : c.rgb;
  body = mix(body, color * .74, back * .82 * (1.0 - fit.w));
  alpha *= show.x; gl_FragColor = vec4(min(body * shade * lit, 1.0) * alpha, alpha);
}`;
// A solid piece: turned and tilted around its middle. `rest` is its light when seen from the front, where the picture must stay as it is.
const SOLID_VERTEX = `attribute vec3 position; attribute vec3 normal; attribute vec2 uv; uniform vec4 view; uniform vec4 place; uniform vec4 turn; uniform float middle; varying vec3 n; varying vec3 rest; varying vec2 t;
vec3 turned(vec3 p) { p = vec3(p.x, p.y * turn.w - p.z * turn.z, p.y * turn.z + p.z * turn.w); return vec3(p.x * turn.y + p.z * turn.x, p.y, p.z * turn.y - p.x * turn.x); }
void main() { rest = normal; n = turned(normal); t = uv; vec3 p = place.xyz + (turned(position - vec3(0.0, middle, 0.0)) + vec3(0.0, middle, 0.0)) * place.w; gl_Position = vec4(p.x * view.x * view.w, (p.y * view.w) * view.y, 0.0, (view.z - p.z) / view.z); }`;
const SOLID_PIXEL = `precision highp float; varying vec3 n; varying vec3 rest; varying vec2 t; uniform sampler2D art; uniform sampler2D erased; uniform vec3 fit;
float light(vec3 m) { float l = max(dot(normalize(m), normalize(vec3(-.45, .55, .9))), 0.0); return .26 * l + .05 * pow(l, 14.0); }
void main() {
  vec4 c = texture2D(art, t); float alpha = c.a;
  if (fit.z > .5) alpha *= texture2D(erased, vec2(.5) + (t - .5) * fit.xy).r;
  if (alpha < .01) discard;
  gl_FragColor = vec4(clamp(c.rgb * (.974 + light(n) - light(rest)), 0.0, 1.0) * alpha, alpha);
}`;
const COPY_VERTEX = `attribute vec2 position; varying vec2 t; void main() { t = position * .5 + .5; gl_Position = vec4(position, 0.0, 1.0); }`;
const COPY_PIXEL = `precision highp float; varying vec2 t; uniform sampler2D art; void main() { gl_FragColor = vec4(vec3(texture2D(art, t).a), 1.0); }`;
const LINE_VERTEX = `attribute vec3 position; attribute vec2 uv; uniform vec4 view; varying vec2 t;
void main() { t = uv; gl_Position = vec4(position.x * view.x * view.w, (position.y * view.w) * view.y, 0.0, (view.z - position.z) / view.z); }`;
const LINE_PIXEL = `precision highp float; varying vec2 t; uniform vec4 color; uniform float soft;
void main() {
  if (soft > .5) { float a = color.a * pow(max(0.0, 1.0 - length(t)), 1.6); gl_FragColor = vec4(color.rgb * a, a); }
  else { float a = 1.0 - smoothstep(.78, 1.0, abs(t.y)); gl_FragColor = vec4(min(color.rgb * (1.12 - .42 * (t.y * .5 + .5)), 1.0) * a, a); }
}`;

// A polished round bar: a bright band above, the dark of the room along its middle, light from the floor below.
const BAR_PIXEL = `precision highp float; varying vec2 t; uniform vec4 color; uniform float soft; uniform float slide;
float band(float at, float size) { float d = (t.y - at) / size; return exp(-d * d); }
void main() {
  float round = sqrt(max(0.0, 1.0 - t.y * t.y)), glint = pow(.5 + .5 * sin((t.x + slide) * 2.1), 6.0), run = .62 + .75 * glint;
  float shade = .34 + .3 * round + .42 * band(-.42, .34) - .2 * band(.3, .26) + .2 * band(.74, .16);
  vec3 body = color.rgb * shade * 1.12 + vec3(1.0, .985, .96) * .72 * band(-.46, .115 + .05 * glint) * run;
  float a = 1.0 - smoothstep(1.0 - soft, 1.0, abs(t.y));
  gl_FragColor = vec4(min(body, 1.0) * a, a) * color.a;
}`;

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

function program(gl: GL, vertex: string, pixel: string) {
  const made = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) ?? 'program');
  return made;
}

// Rasterizes the user's brush corrections, stored as "M x y L x y" on a 1000×1200 photo box.
export function eraseMask(strokes: BrushStroke[], width = 200, height = 240): Uint8Array {
  const mask = new Uint8Array(width * height * 4).fill(255), unit = width / 1000;
  for (const stroke of strokes) {
    const numbers = (stroke.points.match(/[\d.]+/g) ?? []).map(Number), radius = Math.max(.5, stroke.width * unit / 2), value = stroke.restore ? 255 : 0;
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      const ax = numbers[Math.max(0, i - 2)] * unit, ay = numbers[Math.max(1, i - 1)] * unit, bx = numbers[i] * unit, by = numbers[i + 1] * unit, steps = Math.min(400, Math.ceil(Math.hypot(bx - ax, by - ay) / radius) + 1);
      for (let s = 0; s <= steps; s++) {
        const x = ax + (bx - ax) * s / steps, y = ay + (by - ay) * s / steps;
        for (let py = Math.max(0, Math.floor(y - radius)); py <= Math.min(height - 1, y + radius); py++) for (let px = Math.max(0, Math.floor(x - radius)); px <= Math.min(width - 1, x + radius); px++) {
          if ((px - x) ** 2 + (py - y) ** 2 <= radius * radius) mask.fill(value, (py * width + px) * 4, (py * width + px) * 4 + 3);
        }
      }
    }
  }
  return mask;
}

/** A shape that already lies on the graphics chip. */
type Kept = { buffer: WebGLBuffer; count: number };
type Hung = { key: string; picture?: Picture; hang?: ReturnType<typeof hangFor>; sway: Sway; cloth?: Cloth; mask?: WebGLTexture; solid?: WebGLBuffer; shown: number; /** Quick to open and kept. */ small?: Picture; /** `picture` is the full one. */ sharp?: boolean; /** The full one could not be read. */ spoilt?: boolean; /** How the tag of a new piece swings. */ dangle?: Sway };
const LIGHT = '#FFF1DA', LAMP = '#FFDFA8';
// How far the rail has climbed at a place along it: a calm sweep that grows steeper, like a line drawn in one movement.
const rise = (d: number) => .27 * d + .075 * d * d;
// Half the thickness of the rail, how many pieces to each side are kept sharp, and how many have at least their small picture ready.
const BAR = .021, AHEAD = 4, AROUND = 40;

// Draws the rail, the hangers and the clothes. `rack` shows a row that recedes, `solo` one large piece.
export class StageEngine {
  readonly glide = new Glide();
  calm = false; zoom = 1;
  spin = 0; spinGoal = 0; tilt = 0; tiltGoal = 0; grab?: Grab;
  onIndex?: (index: number) => void;
  onDirty?: () => void;
  /** The pieces that carry a "NEW" tag. */
  tagged: ReadonlySet<string> = new Set();
  private tag?: Picture; private tagAsked = false;
  /** Pieces came or went before the one in front: its number changed by this much, its place on the screen did not. */
  onShift?: (by: number) => void;
  private loading = false; private quiet = 0; private greeted = false; private spinSpeed = 0; private tiltSpeed = 0; private lastIndex = 0; private closed = false;
  private items: Garment[] = []; private stage: Theme['stage'];
  private hung = new Map<string, Hung>();
  private cloths: WebGLProgram; private hangs: WebGLProgram; private lines: WebGLProgram; private bars: WebGLProgram;
  private buffers: Record<'position' | 'normal' | 'uv' | 'index' | 'line', WebGLBuffer>;
  private solids: WebGLProgram; private copies: WebGLProgram; private solidOrder: [WebGLBuffer, WebGLBuffer]; private solidCount = 0;
  private places: Record<string, WebGLUniformLocation | null> = {}; private slots = new Map<WebGLProgram, Record<string, number>>(); private kept = new Map<string, Kept>(); private standing = '';
  private indexCount: number;

  constructor(private gl: GL, private mode: 'rack' | 'solo', stage: Theme['stage']) {
    this.stage = stage;
    this.cloths = program(gl, CLOTH_VERTEX, CLOTH_PIXEL); this.lines = program(gl, LINE_VERTEX, LINE_PIXEL);
    this.hangs = program(gl, HANG_VERTEX, CLOTH_PIXEL); this.bars = program(gl, LINE_VERTEX, BAR_PIXEL);
    this.solids = program(gl, SOLID_VERTEX, SOLID_PIXEL); this.copies = program(gl, COPY_VERTEX, COPY_PIXEL);
    this.solidOrder = [false, true].map(fromRight => { const buffer = gl.createBuffer()!, order = reliefIndex(fromRight); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW); this.solidCount = order.length; return buffer; }) as [WebGLBuffer, WebGLBuffer];
    this.buffers = { position: gl.createBuffer()!, normal: gl.createBuffer()!, uv: gl.createBuffer()!, index: gl.createBuffer()!, line: gl.createBuffer()! };
    const uv: number[] = [], index: number[] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      uv.push(c / (COLS - 1), r / (ROWS - 1));
      if (r && c) { const i = r * COLS + c; index.push(i - COLS - 1, i - 1, i - COLS, i - COLS, i - 1, i); }
    }
    this.indexCount = index.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.uv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    for (const name of ['view', 'color', 'look', 'fit', 'art', 'erased', 'show', 'lit']) this.places[name] = gl.getUniformLocation(this.cloths, name);
    for (const name of ['view', 'color', 'look', 'fit', 'art', 'erased', 'show', 'place', 'turn', 'cut', 'grow', 'lit']) this.places[`hang-${name}`] = gl.getUniformLocation(this.hangs, name);
    for (const name of ['view', 'place', 'turn', 'middle', 'art', 'erased', 'fit']) this.places[`solid-${name}`] = gl.getUniformLocation(this.solids, name);
    for (const name of ['view', 'color', 'soft']) { this.places[`line-${name}`] = gl.getUniformLocation(this.lines, name); this.places[`bar-${name}`] = gl.getUniformLocation(this.bars, name); }
    this.places['bar-slide'] = gl.getUniformLocation(this.bars, 'slide');
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  close() { this.closed = true; }
  setStage(stage: Theme['stage']) { this.stage = stage; }
  get scroll() { return this.glide.scroll; }
  get goal() { return this.glide.goal; }
  /** Takes over the pieces and returns which one is in front. That one stays exactly where it is; another selection without it starts at its beginning. */
  setItems(items: Garment[], index?: number): number {
    const { glide } = this, old = Math.round(glide.dragging ? glide.scroll : glide.goal), last = Math.max(0, items.length - 1), front = items.findIndex(item => item.id === this.items[old]?.id);
    const near = Math.abs(items.length - this.items.length) < 2;
    this.items = items;
    if (index !== undefined) glide.put(clamp(index, 0, last));
    else if (front >= 0) { if (front !== old) { glide.shift(front - old); this.onShift?.(front - old); } }
    else if (near) glide.goal = clamp(glide.goal, 0, last);
    else { glide.put(0); this.still(); }
    return this.lastIndex = clamp(Math.round(glide.scroll), 0, last);
  }
  go(index: number) { this.glide.goal = clamp(Math.round(index), 0, Math.max(0, this.items.length - 1)); }
  /** Shows this piece at once, without passing the others. */
  put(index: number) { this.glide.put(clamp(index, 0, Math.max(0, this.items.length - 1))); this.still(); }
  // After a jump the clothes hang still instead of being thrown aside.
  private still() { for (const entry of this.hung.values()) { entry.sway = new Sway(); entry.dangle = undefined; } }

  /** Whether this piece has a body that can be looked at from the side. Its back is unknown, so it does not turn all the way. */
  solid(index: number) { const item = this.items[index]; return !!item && !!this.hung.get(item.id)?.solid; }

  private get halfHeight() { return this.gl.drawingBufferHeight / Math.max(1, this.gl.drawingBufferWidth); }
  private get size() { return this.mode === 'solo' ? Math.min(1.3, this.halfHeight * .84) : this.tall ? Math.min(1.24, (this.top - this.floor - .04) / 1.34) : .98; }
  // What stands on the floor has the whole width to itself when shown alone.
  private sizeOf(stand: boolean) { return stand && this.mode === 'solo' ? this.size * 1.4 : this.size; }
  /** Where the rail enters on the left, as a share of the height from above. A full screen sets it below the page's own bars and the name. */
  entry?: number;
  // The rail climbs, so the name above it only has to clear the part it reaches.
  private get top() { return this.tall && this.entry !== undefined ? Math.min(this.halfHeight * .42, (1 - 2 * this.entry) * this.halfHeight * 1.06 - rise(.45)) : this.halfHeight * .42; }
  // A rack that fills the screen of a phone.
  private get tall() { return this.mode === 'rack' && this.halfHeight > 1.6; }
  // The rail climbs from the lower left to the upper right and leads away from the viewer. It stands still; the clothes glide along it.
  private along(d: number): Vec {
    if (this.mode === 'solo') return { x: d * 2.3, y: this.halfHeight * .57 + rise(d) * .45, z: -.2 * d };
    if (this.tall) return { x: -.2 + 1.2 * d, y: this.top + rise(d) * 1.12, z: -.6 * d };
    return { x: -.27 + 1.0 * d, y: this.top + rise(d), z: -.55 * d };
  }
  private get floor() { return -this.halfHeight * (this.mode === 'solo' ? .42 : this.tall ? .5 : .74); }
  private get plinth() { return this.mode === 'solo' ? .3 : .36; }
  // Where a piece is held: on the line, or on top of its plinth.
  private hold(index: number, stand = stands(this.items[index])): Vec {
    const at = this.along(index - this.scroll);
    if (stand) at.y = this.floor + this.plinth;
    return at;
  }
  private turned(d: number, stand: boolean) { return stand && this.mode === 'rack' ? this.yaw(d) * .35 : this.yaw(d); }
  private yaw(d: number) { return this.mode === 'solo' ? this.spin : (this.calm ? 0 : .07) - clamp(d, -1, 1.5) * .3; }

  // Which piece is under a point given in −1…1 screen coordinates, and where on it.
  pick(x: number, y: number): { index: number; u: number; v: number } | undefined {
    let best: { index: number; u: number; v: number; far: number } | undefined;
    for (let index = Math.max(0, Math.ceil(this.scroll - 1.2)); index < Math.min(this.items.length, this.scroll + 3); index++) {
      const entry = this.hung.get(this.items[index].id); if (!entry?.hang) continue;
      if (entry.cloth) { const { position } = entry.cloth; for (let i = 0; i < position.length; i += 3) {
        const depth = (EYE - position[i + 2]) / EYE, far = Math.hypot(position[i] * this.zoom / depth - x, position[i + 1] * this.zoom / depth - y * this.halfHeight);
        if (far < .12 * this.zoom && (!best || far < best.far)) best = { index, far, u: i / 3 % COLS / (COLS - 1), v: Math.floor(i / 3 / COLS) / (ROWS - 1) };
      } continue; }
      const { shape, stand } = entry.hang, at = this.hold(index, !!stand), size = this.sizeOf(!!stand), depth = (EYE - at.z) / EYE / this.zoom;
      const u = (x * depth - at.x) / (shape.width * size) + .5, v = (at.y + shape.top * size - y * this.halfHeight * depth) / (shape.height * size);
      // The piece in front lies over the one behind it.
      if (!best && u > 0 && u < 1 && v > -.05 && v < 1.02) best = { index, u, v, far: 0 };
    }
    return best;
  }

  private keyOf(item: Garment) { return [item.image, item.art, item.secondImage, item.preferredAngle, item.cutout, item.studio, item.color, item.subtype, item.category, item.brush?.length].join('|'); }
  // Small pictures open in a moment and are fetched for the whole neighbourhood, also on the way, so no place on the rail is ever empty.
  // Opening a sharp one holds up the drawing, so that waits until the row is at rest: one at a time, nearest first.
  private load(first: number, last: number) {
    if (this.loading) return;
    const near = Math.round(this.scroll), nearest = (reach: number, missing: (item: Garment) => boolean) => {
      for (let step = 0; step <= reach; step++) for (const i of [near + step, near - step]) if (this.items[i] && missing(this.items[i])) return i;
      return -1;
    };
    const small = nearest(AROUND, item => this.hung.get(item.id)?.key !== this.keyOf(item));
    // What is in front gets its sharp picture first, the neighbourhood comes after.
    const sharp = this.resting && (small < 0 || (small < first || small > last)) ? nearest(AHEAD, item => { const entry = this.hung.get(item.id); return !!entry?.picture && !entry.sharp && !entry.spoilt; }) : -1;
    if (sharp >= 0 && (small < 0 || (sharp >= first && sharp <= last))) this.sharpen(this.items[sharp]);
    else if (small >= 0) this.open(this.items[small]);
  }
  private get resting() { return !this.glide.dragging && Math.abs(this.glide.speed) < .05 && this.quiet > .15; }
  private done(run: () => void) { if (this.closed) return; run(); this.loading = false; this.onDirty?.(); }
  private open(item: Garment) {
    const entry: Hung = { key: this.keyOf(item), sway: new Sway(), shown: this.calm || this.greeted ? 1 : 0 }, { gl } = this;
    this.loading = true;
    loadSmall(gl, item).then(async small => {
      const picture = small ?? await loadTexture(gl, item); if (this.closed || !picture) return;
      if (!small) entry.sharp = true;
      if (!picture.drawn && item.brush?.length && !(item.category === 'Ayakkabılar' && item.preferredAngle === 'second')) {
        entry.mask = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, entry.mask);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 200, 240, 0, gl.RGBA, gl.UNSIGNED_BYTE, eraseMask(item.brush));
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
      }
      entry.picture = picture; entry.small = small; entry.hang = hangFor(item, picture);
      // Only the large piece can be pulled by hand; the row needs no cloth of its own.
      if (this.mode === 'solo' && !this.bodied(item, entry)) entry.cloth = new Cloth(entry.hang.shape);
    }).catch(() => { /* It stays away; the row goes on without it. */ }).then(() => this.done(() => {
      const old = this.hung.get(item.id);
      // A piece that got a new picture keeps hanging where it was.
      if (old) { entry.shown = old.shown; entry.sway = old.sway; this.drop(old); }
      this.hung.set(item.id, entry);
    }));
  }
  private bodied(item: Garment, { picture }: Hung) { return stands(item) && !picture!.drawn && !isFramed(item, picture!); }
  private sharpen(item: Garment) {
    const entry = this.hung.get(item.id)!; let picture: Picture | undefined, failed = false;
    this.loading = true;
    // A finger may have come down while the file was looked up: then it waits for the next rest.
    loadTexture(this.gl, item, entry.picture, () => !this.closed && this.resting).then(made => { picture = made; }).catch(() => { failed = true; }).then(() => this.done(() => {
      if (failed) entry.spoilt = true;
      if (!picture) return;
      if (this.hung.get(item.id) !== entry) { this.gl.deleteTexture(picture.texture); return; }
      entry.picture = picture; entry.sharp = true;
      if (this.bodied(item, entry)) { try { entry.solid = this.solidOf(picture, entry.hang!.shape); } catch { /* It is then shown flat. */ } }
    }));
  }
  private drop(entry: Hung) {
    for (const picture of new Set([entry.picture, entry.small])) if (picture && !picture.drawn) this.gl.deleteTexture(picture.texture);
    if (entry.mask) this.gl.deleteTexture(entry.mask);
    if (entry.solid) this.gl.deleteBuffer(entry.solid);
  }
  // Reads the outline of a picture back from the graphics chip and builds the body that belongs to it.
  private solidOf(picture: Picture, { width, height, top }: Shape): WebGLBuffer | undefined {
    const { gl } = this, across = 96, down = Math.max(24, Math.min(128, Math.round(across / picture.aspect))), target = gl.createTexture()!, frame = gl.createFramebuffer()!, corners = gl.createBuffer()!;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, target); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, across, down, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
    const pixels = new Uint8Array(across * down * 4), ready = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ready) {
      this.fresh(); gl.viewport(0, 0, across, down); gl.useProgram(this.copies); gl.bindTexture(gl.TEXTURE_2D, picture.texture); gl.uniform1i(gl.getUniformLocation(this.copies, 'art'), 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); this.attribute(this.copies, 'position', 2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.readPixels(0, 0, across, down, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(frame); gl.deleteTexture(target); gl.deleteBuffer(corners);
    if (!ready) return;
    const alpha = new Uint8Array(across * down); for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4];
    // An empty or a full picture has no outline to go by.
    const filled = alpha.reduce((sum, value) => sum + (value > 110 ? 1 : 0), 0) / alpha.length;
    if (filled < .08 || filled > .93) return;
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, reliefMesh(reliefFrom(alpha, across, down, picture.aspect), width, height, top, width * .26), gl.STATIC_DRAW);
    return buffer;
  }
  // Far pieces give their sharp picture back and keep the small one; only very far ones go altogether.
  private forgetFar() {
    const places = new Map(this.items.map((item, i) => [item.id, i]));
    for (const [id, entry] of this.hung) {
      const index = places.get(id), away = index === undefined ? Infinity : Math.abs(index - this.scroll);
      if (away > AROUND + 6 && this.hung.size > AROUND * 2) { this.drop(entry); this.hung.delete(id); }
      else if (away > AHEAD + 3 && entry.sharp && entry.small && entry.picture !== entry.small) {
        this.gl.deleteTexture(entry.picture!.texture); if (entry.solid) this.gl.deleteBuffer(entry.solid);
        entry.picture = entry.small; entry.solid = undefined; entry.sharp = false;
      }
    }
  }

  // Draws one frame. Returns false once everything has come to rest, so the loop can stop.
  frame(seconds: number): boolean {
    const { gl } = this, dt = clamp(seconds, .001, .05);
    this.glide.step(dt, this.calm);
    if (this.glide.dragging || Math.abs(this.glide.speed) > .05) { this.quiet = 0; stirred(); } else this.quiet += dt;
    if (this.calm) { this.spin = this.spinGoal; this.tilt = this.tiltGoal; }
    for (let i = 0; i < 4; i++) { this.spinSpeed += ((this.spinGoal - this.spin) * 40 - this.spinSpeed * 9) * dt / 4; this.spin += this.spinSpeed * dt / 4; this.tiltSpeed += ((this.tiltGoal - this.tilt) * 40 - this.tiltSpeed * 9) * dt / 4; this.tilt += this.tiltSpeed * dt / 4; }
    const index = clamp(Math.round(this.scroll), 0, Math.max(0, this.items.length - 1));
    if (index !== this.lastIndex) { this.lastIndex = index; this.onIndex?.(index); }

    const half = this.halfHeight, view: [number, number, number, number] = [1, 1 / half, EYE, this.zoom];
    // Waits for the picture before, so that a phone that draws slowly never collects a queue of old ones behind the finger.
    gl.flushEXP?.();
    this.fresh(); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clear(gl.COLOR_BUFFER_BIT);
    const reach = this.mode === 'solo' ? 1 : 3, first = Math.max(0, Math.ceil(this.scroll - 1.2)), lastSeen = Math.min(this.items.length - 1, Math.floor(this.scroll + reach));
    let lively = 0;
    this.load(first, lastSeen);
    const seen: { item: Garment; entry: Hung; at: Vec; yaw: number; size: number }[] = [];
    for (let i = lastSeen; i >= first; i--) {
      const entry = this.hung.get(this.items[i].id); if (!entry?.picture || !entry.hang) continue;
      const stand = !!entry.hang.stand, at = this.hold(i, stand), yaw = this.turned(i - this.scroll, stand), size = this.sizeOf(stand);
      if (entry.shown < 1) { entry.shown = Math.min(1, entry.shown + dt * 7); lively = 1; }
      lively = Math.max(lively, entry.cloth ? entry.cloth.update(dt, at, yaw, size, i === index ? this.grab : undefined, this.calm) : stand ? 0 : entry.sway.update(dt, at, this.calm) * 6);
      if (this.tag && this.tagged.has(this.items[i].id)) lively = Math.max(lively, (entry.dangle ??= new Sway()).update(dt, at, this.calm) * 6);
      seen.push({ item: this.items[i], entry, at, yaw, size });
    }
    this.spot(view);
    if (this.items.some(item => !stands(item))) this.rail(view);
    for (const one of seen) this.shadow(view, one.entry, one.at, one.yaw, one.size);
    for (const one of seen) {
      this.garment(view, one.item, one.entry, one.at, one.yaw, one.size);
      if (this.tagged.has(one.item.id)) this.label(view, one.entry, one.at, one.yaw, one.size);
    }
    gl.flush(); gl.endFrameEXP();
    if (this.quiet > .1 && seen.length) this.greeted = true;
    this.forgetFar();
    // It also goes on for the short wait before the sharp pictures.
    return !!this.grab || this.glide.busy || lively > .03 || (!this.glide.dragging && this.quiet <= .2) || Math.abs(this.spinGoal - this.spin) > .002 || Math.abs(this.tiltGoal - this.tilt) > .002;
  }
  // One bent piece of polished metal with a line of light under it, which washes down the wall.
  private rail(view: number[]) {
    const solo = this.mode === 'solo', thick = solo ? BAR * 1.1 : BAR, dark = this.stage.glow < .3;
    // The rail stands still, so its shape is sent to the graphics chip once.
    const moved = (x: number, y: number, z: number) => () => { const points: Vec[] = []; for (let d = solo ? -.9 : -1.3; d <= (solo ? .9 : 2.6); d += solo ? .06 : .09) { const at = this.along(d); points.push({ x: at.x + x, y: at.y + y, z: at.z + z }); } return points; };
    this.fixed(view, 'wash', moved(.02, -.16, -.1), .34, LIGHT, dark ? .2 : .42, true);
    this.fixed(view, 'shade', moved(.04, -.1, -.06), thick * 2.2, this.stage.shade, dark ? .3 : .2, true);
    // A brighter stretch of the light waits above the front piece and runs ahead of a swipe.
    const lead = solo ? 0 : clamp(this.glide.speed * .09, -.7, .9), bright: Vec[] = [];
    for (let i = -8; i <= 8; i++) { const point = this.along(lead + i * .07); bright.push({ x: point.x, y: point.y - thick, z: point.z }); }
    this.fixed(view, 'lamp', moved(0, -thick, 0), thick * 1.9, LAMP, dark ? .42 : .5, true);
    this.stroke(view, bright, thick * 3.8, LAMP, dark ? .8 : .9, true, true);
    this.fixed(view, 'edge', moved(0, -thick * 1.02, 0), thick * .24, LIGHT);
    this.fixed(view, 'bar', moved(0, 0, 0), thick, this.stage.line);
    this.stroke(view, bright, thick * .5, '#FFFFFF', 1, true, true);
  }
  // The light that stays where the front piece hangs.
  private spot(view: number[]) {
    const at = this.along(0), solo = this.mode === 'solo', wide = solo ? .95 : .92 * this.size, tall = 1.02 * this.size, data: number[] = [];
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) data.push(at.x + x * wide, at.y - .62 * this.size + y * tall, -.2, x, y);
    this.strip(view, data, [...rgb(LIGHT), this.stage.glow < .3 ? .24 : .4], true);
  }
  // A ribbon that always faces the viewer, shaded across its width so it reads as round.
  private stroke(view: number[], points: Vec[], width: number, color: string, opacity = 1, soft = false, ends = false) {
    this.ribbon(view, this.shapeOf(points, width, soft, ends), width, color, opacity, soft);
  }
  /** A stroke that keeps its shape from frame to frame. */
  private fixed(view: number[], name: string, points: () => Vec[], width: number, color: string, opacity = 1, soft = false) {
    const { gl } = this, stand = `${this.halfHeight}|${this.entry}`;
    if (stand !== this.standing) { this.kept.forEach(({ buffer }) => gl.deleteBuffer(buffer)); this.kept.clear(); this.standing = stand; }
    let kept = this.kept.get(name);
    if (!kept) {
      const data = this.shapeOf(points(), width, soft, false), buffer = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      this.kept.set(name, kept = { buffer, count: data.length / 5 });
    }
    this.ribbon(view, kept, width, color, opacity, soft);
  }
  private shapeOf(points: Vec[], width: number, soft: boolean, ends: boolean): number[] {
    const data: number[] = []; let run = 0;
    points.forEach((point, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], length = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / length * width, ny = (b.x - a.x) / length * width;
      if (i) run += Math.hypot(point.x - a.x, point.y - a.y);
      const along = ends ? 2 * i / (points.length - 1) - 1 : soft ? 0 : run;
      data.push(point.x + nx, point.y + ny, point.z, along, -1, point.x - nx, point.y - ny, point.z, along, 1);
    });
    return data;
  }
  private ribbon(view: number[], data: number[] | Kept, width: number, color: string, opacity: number, soft: boolean) {
    if (soft) this.strip(view, data, [...rgb(color), opacity], true);
    else this.strip(view, data, [...rgb(color), opacity], false, Math.min(.6, 2.2 / Math.max(1, width * this.zoom * this.gl.drawingBufferWidth / 2)));
  }
  // `metal` draws a polished bar; it is the share of its width that is left for a smooth edge.
  private strip(view: number[], data: number[] | Kept, color: number[], soft: boolean, metal?: number) {
    const { gl } = this, owner = metal ? this.bars : this.lines, name = metal ? 'bar' : 'line';
    gl.useProgram(owner);
    gl.uniform4f(this.places[`${name}-view`], view[0], view[1], view[2], view[3]); gl.uniform4f(this.places[`${name}-color`], color[0], color[1], color[2], color[3]); gl.uniform1f(this.places[`${name}-soft`], metal ?? (soft ? 1 : 0));
    if (metal) gl.uniform1f(this.places['bar-slide'], this.scroll * .5);
    if (Array.isArray(data)) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.line); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); }
    else gl.bindBuffer(gl.ARRAY_BUFFER, data.buffer);
    this.attribute(owner, 'position', 3, 20, 0); this.attribute(owner, 'uv', 2, 20, 12);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, Array.isArray(data) ? data.length / 5 : data.count);
  }
  // A round plinth: the side, darker towards the right, then its lit top and the shade of what stands on it.
  private block(view: number[], at: Vec, radius: number) {
    const side: number[] = [], top: number[] = [], shade: number[] = [], flat = radius * .16;
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * i / 24, x = -Math.cos(a) * radius, y = -Math.sin(a) * flat, tone = -.1 + i / 24 * .85;
      side.push(at.x + x, at.y + y, at.z, 0, tone, at.x + x, this.floor + y, at.z, 0, tone);
      top.push(at.x + x, at.y + y, at.z, 0, -.72, at.x + x, at.y - y, at.z, 0, -.72);
    }
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shade.push(at.x + x * radius * .86, at.y + y * flat * .8, at.z, x, y);
    this.strip(view, side, [...rgb(this.stage.plinth), 1], false); this.strip(view, top, [...rgb(this.stage.plinth), 1], false); this.strip(view, shade, [...rgb(this.stage.shade), .4], true);
  }
  // A channel still tied to the body of a shoe that has been put away would stop every further drawing, so each round starts with all of them closed.
  private fresh() { for (let i = 0; i < 4; i++) this.gl.disableVertexAttribArray(i); }
  private attribute(owner: WebGLProgram, name: string, count: number, stride = 0, offset = 0) {
    // Asking the graphics chip makes everything wait until it has caught up, so each place is asked for only once.
    let known = this.slots.get(owner);
    if (!known) this.slots.set(owner, known = {});
    const place = known[name] ??= this.gl.getAttribLocation(owner, name);
    this.gl.enableVertexAttribArray(place); this.gl.vertexAttribPointer(place, count, this.gl.FLOAT, false, stride, offset);
  }

  // What a piece casts on the floor and on the wall behind it.
  private shadow(view: number[], entry: Hung, at: Vec, yaw: number, size: number) {
    const { gl } = this, { shape, stand } = entry.hang!, floor = this.floor, wide = (.16 + .4 * Math.abs(Math.cos(yaw))) * size * (stand ? 1.3 : 1), tall = .075 * size, data: number[] = [], roll = entry.cloth?.roll ?? entry.sway.roll;
    const x = stand ? at.x : at.x + (Math.sin(roll) * shape.height + entry.sway.hem) * size;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) data.push(x + dx * wide, floor + dy * tall, at.z, dx, dy);
    this.strip(view, data, [...rgb(this.stage.shade), .34 * entry.shown], true);
    if (stand) { this.block(view, at, shape.width * size * .5 + .1); return; }
    this.hang(view, entry, { x: at.x + .055, y: at.y - .05, z: at.z - .12 }, yaw, size, rgb(this.stage.shade), true);
  }
  // The front piece stands in the light; those further along wait in the half shade.
  private lit(at: Vec) { return this.mode === 'solo' ? 1.03 : 1.03 - .2 * Math.min(1, Math.abs(at.z) / .9); }
  // The tag of a new piece: a thread from the neck of the hanger, over the shoulder, with the card swinging on it. On a plinth it hangs over the edge.
  private label(view: number[], entry: Hung, hook: Vec, yaw: number, size: number) {
    if (this.mode === 'solo') return;
    if (!this.tag) {
      if (!this.tagAsked) { this.tagAsked = true; loadTag(this.gl).then(tag => { if (!this.closed) { this.tag = tag; this.onDirty?.(); } }).catch(() => { /* The piece hangs without it. */ }); }
      return;
    }
    const { gl, places } = this, stand = !!entry.hang!.stand, roll = stand ? 0 : entry.sway.roll, swing = clamp((entry.dangle?.roll ?? 0) * 3.4, -.3, .3) + (stand ? .05 : -.07);
    const place = (x: number, y: number): Vec => { const turned = (x * Math.cos(roll) - y * Math.sin(roll)) * size; return { x: hook.x + turned * Math.cos(yaw), y: hook.y + (x * Math.sin(roll) + y * Math.cos(roll)) * size, z: hook.z - turned * Math.sin(yaw) }; };
    const thread = stand ? [place(.2, .1), place(.25, .05), place(.265, -.02)] : [place(.006, -.07), place(.07, -.1), place(.17, -.165), place(.205, -.25)], end = thread[thread.length - 1];
    const card = { picture: this.tag, hang: { shape: { width: .21, height: .336, top: .05, stiff: true } }, sway: { roll: swing, hem: 0 }, shown: entry.shown } as unknown as Hung;
    this.hang(view, card, { x: end.x + .016, y: end.y - .02, z: end.z }, yaw, size, rgb(this.stage.shade), true);
    this.stroke(view, thread, .0045 * size, '#8C1F2B');
    this.hang(view, card, end, yaw, size, [1, 1, 1], false, () => { gl.uniform4f(places['hang-look'], 0, 0, 0, 0); gl.uniform4f(places['hang-fit'], 1, 1, .625, 0); });
  }
  private hang(view: number[], entry: Hung, at: Vec, yaw: number, size: number, color: number[], ghost: boolean, dress?: () => void) {
    const { gl, places } = this, { shape } = entry.hang!, roll = entry.cloth ? entry.cloth.roll : entry.sway.roll;
    gl.useProgram(this.hangs);
    gl.uniform4f(places['hang-view'], view[0], view[1], view[2], view[3]); gl.uniform4f(places['hang-place'], at.x, at.y, at.z, size);
    gl.uniform4f(places['hang-turn'], Math.sin(yaw), Math.cos(yaw), Math.sin(roll), Math.cos(roll)); gl.uniform4f(places['hang-cut'], shape.width, shape.height, shape.top, shape.stiff ? 0 : entry.sway.hem);
    gl.uniform1f(places['hang-grow'], ghost ? 1.14 : 1); gl.uniform1f(places['hang-lit'], this.lit(at)); gl.uniform3f(places['hang-color'], color[0], color[1], color[2]); gl.uniform2f(places['hang-show'], entry.shown, ghost ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, entry.picture!.texture); gl.uniform1i(places['hang-art'], 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, entry.mask ?? entry.picture!.texture); gl.uniform1i(places['hang-erased'], 1);
    dress?.();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.uv); this.attribute(this.hangs, 'uv', 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.index); gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
  }
  private garment(view: number[], item: Garment, entry: Hung, hook: Vec, yaw: number, size: number) {
    const { gl } = this, { cloth } = entry, picture = entry.picture!, { shape, strings, stand } = entry.hang!, roll = cloth ? cloth.roll : stand ? 0 : entry.sway.roll;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll);
    const place = ([x, y]: [number, number]): Vec => { const turned = (x * cr - y * sr) * size; return { x: hook.x + turned * cy, y: hook.y + (x * sr + y * cr) * size, z: hook.z - turned * sy }; };
    for (const string of strings) this.stroke(view, string.points.map(place), string.width * size, this.stage.hanger);

    if (entry.solid) {
      const tilt = this.mode === 'solo' ? this.tilt : 0, wide = Math.min(1, 1.2 * picture.aspect);
      gl.useProgram(this.solids);
      gl.uniform4f(this.places['solid-view'], view[0], view[1], view[2], view[3]); gl.uniform4f(this.places['solid-place'], hook.x, hook.y, hook.z, size); gl.uniform4f(this.places['solid-turn'], sy, cy, Math.sin(tilt), Math.cos(tilt));
      gl.uniform1f(this.places['solid-middle'], shape.height * .3); gl.uniform3f(this.places['solid-fit'], wide, wide / picture.aspect / 1.2, entry.mask ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture.texture); gl.uniform1i(this.places['solid-art'], 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, entry.mask ?? picture.texture); gl.uniform1i(this.places['solid-erased'], 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, entry.solid); this.attribute(this.solids, 'position', 3, 32, 0); this.attribute(this.solids, 'normal', 3, 32, 12); this.attribute(this.solids, 'uv', 2, 32, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.solidOrder[yaw < 0 ? 1 : 0]); gl.drawElements(gl.TRIANGLES, this.solidCount, gl.UNSIGNED_SHORT, 0);
      return;
    }
    const framed = isFramed(item, picture), box = Math.min(1, 1.2 * picture.aspect), dress = (prefix: string) => {
      gl.uniform4f(this.places[`${prefix}look`], picture.drawn ? 1 : 0, shape.stiff ? 0 : picture.drawn ? .3 : framed ? .1 : .16, framed ? 1 : 0, entry.mask ? 1 : 0);
      // Photo box used by the brush: the photo is centred inside 1000×1200.
      gl.uniform4f(this.places[`${prefix}fit`], box, box / picture.aspect / 1.2, picture.aspect, stand ? 1 : 0);
    };
    if (!cloth) { this.hang(view, entry, hook, yaw, size, rgb(item.color), false, () => dress('hang-')); return; }
    gl.useProgram(this.cloths);
    gl.uniform4f(this.places.view, view[0], view[1], view[2], view[3]); gl.uniform3f(this.places.color, ...rgb(item.color)); gl.uniform2f(this.places.show, entry.shown, 0); gl.uniform1f(this.places.lit, 1.03); dress('');
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture.texture); gl.uniform1i(this.places.art, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, entry.mask ?? picture.texture); gl.uniform1i(this.places.erased, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position); gl.bufferData(gl.ARRAY_BUFFER, cloth.position, gl.DYNAMIC_DRAW); this.attribute(this.cloths, 'position', 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.normal); gl.bufferData(gl.ARRAY_BUFFER, cloth.normal, gl.DYNAMIC_DRAW); this.attribute(this.cloths, 'normal', 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.uv); this.attribute(this.cloths, 'uv', 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.index); gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
  }
}
