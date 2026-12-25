import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { COLS, Cloth, Grab, ROWS, Vec } from './cloth';
import type { BrushStroke, Garment } from './domain';
import { hangFor, isFramed, loadTexture, Picture, stands } from './stage-art';
import type { Theme } from './theme';

type GL = ExpoWebGLRenderingContext;
const EYE = 4;
const CLOTH_VERTEX = `attribute vec3 position; attribute vec3 normal; attribute vec2 uv; uniform vec4 view; varying vec3 n; varying vec2 t; varying vec3 at;
void main() { n = normal; t = uv; at = position; gl_Position = vec4(position.x * view.x * view.w, (position.y * view.w) * view.y, 0.0, (view.z - position.z) / view.z); }`;
const CLOTH_PIXEL = `precision highp float; varying vec3 n; varying vec2 t; varying vec3 at;
uniform sampler2D art; uniform sampler2D erased; uniform vec3 color; uniform vec4 look; uniform vec4 fit;
// fit: brush box, aspect, keep the picture when seen from behind
// look: tint with color, fold strength, rounded card, use erased mask
void main() {
  vec4 c = texture2D(art, t);
  float alpha = c.a;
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
  gl_FragColor = vec4(min(body * shade, 1.0) * alpha, alpha);
}`;
const LINE_VERTEX = `attribute vec3 position; attribute vec2 uv; uniform vec4 view; varying vec2 t;
void main() { t = uv; gl_Position = vec4(position.x * view.x * view.w, (position.y * view.w) * view.y, 0.0, (view.z - position.z) / view.z); }`;
const LINE_PIXEL = `precision highp float; varying vec2 t; uniform vec4 color; uniform float soft;
void main() {
  if (soft > .5) { float a = color.a * pow(max(0.0, 1.0 - length(t)), 1.6); gl_FragColor = vec4(color.rgb * a, a); }
  else { float a = 1.0 - smoothstep(.78, 1.0, abs(t.y)); gl_FragColor = vec4(min(color.rgb * (1.12 - .42 * (t.y * .5 + .5)), 1.0) * a, a); }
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

type Hung = { key: string; picture?: Picture; cloth?: Cloth; mask?: WebGLTexture; failed?: boolean };

// Draws the line, the hangers and the clothes. `rack` shows a row that recedes, `solo` one large piece.
export class StageEngine {
  scroll = 0; goal = 0; dragging = false; calm = false; zoom = 1;
  spin = 0; spinGoal = 0; grab?: Grab;
  onIndex?: (index: number) => void;
  onDirty?: () => void;
  private speed = 0; private spinSpeed = 0; private lastIndex = 0; private closed = false;
  private items: Garment[] = []; private stage: Theme['stage'];
  private hung = new Map<string, Hung>();
  private cloths: WebGLProgram; private lines: WebGLProgram;
  private buffers: Record<'position' | 'normal' | 'uv' | 'index' | 'line', WebGLBuffer>;
  private places: Record<string, WebGLUniformLocation | null> = {};
  private indexCount: number;

  constructor(private gl: GL, private mode: 'rack' | 'solo', stage: Theme['stage']) {
    this.stage = stage;
    this.cloths = program(gl, CLOTH_VERTEX, CLOTH_PIXEL); this.lines = program(gl, LINE_VERTEX, LINE_PIXEL);
    this.buffers = { position: gl.createBuffer()!, normal: gl.createBuffer()!, uv: gl.createBuffer()!, index: gl.createBuffer()!, line: gl.createBuffer()! };
    const uv: number[] = [], index: number[] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      uv.push(c / (COLS - 1), r / (ROWS - 1));
      if (r && c) { const i = r * COLS + c; index.push(i - COLS - 1, i - 1, i - COLS, i - COLS, i - 1, i); }
    }
    this.indexCount = index.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.uv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    for (const name of ['view', 'color', 'look', 'fit', 'art', 'erased']) this.places[name] = gl.getUniformLocation(this.cloths, name);
    for (const name of ['view', 'color', 'soft']) this.places[`line-${name}`] = gl.getUniformLocation(this.lines, name);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  close() { this.closed = true; }
  setStage(stage: Theme['stage']) { this.stage = stage; }
  setItems(items: Garment[], index?: number) {
    const same = this.items.length === items.length && this.items.every((item, i) => item.id === items[i].id);
    this.items = items;
    if (index !== undefined) { this.scroll = this.goal = this.lastIndex = index; this.speed = 0; }
    else if (!same) { const next = clamp(this.goal, 0, Math.max(0, items.length - 1)); this.goal = next; this.scroll = next + 1.2; }
  }
  go(index: number) { this.goal = clamp(index, 0, Math.max(0, this.items.length - 1)); }

  private get halfHeight() { return this.gl.drawingBufferHeight / Math.max(1, this.gl.drawingBufferWidth); }
  private get size() { return this.mode === 'solo' ? Math.min(1.3, this.halfHeight * .84) : this.tall ? 1.24 : 1; }
  // A rack that fills the screen of a phone.
  private get tall() { return this.mode === 'rack' && this.halfHeight > 1.6; }
  // The line rises to the right and away from the viewer, straight enough to also read as a rod.
  private along(d: number): Vec {
    if (this.mode === 'solo') return { x: d * 2.3, y: this.halfHeight * .66 + d * .32, z: -Math.abs(d) * .5 };
    if (this.tall) return { x: -.24 + 1.12 * d, y: this.halfHeight * .44 + .52 * d, z: -1.3 * d };
    return { x: -.28 + .92 * d, y: this.halfHeight * .5 + .5 * d, z: -1.3 * d };
  }
  private get floor() { return -this.halfHeight * (this.mode === 'solo' ? .42 : this.tall ? .5 : .74); }
  private get plinth() { return this.mode === 'solo' ? .34 : .36; }
  // Where a piece is held: on the line, or on top of its plinth.
  private hold(index: number, stand = stands(this.items[index])): Vec {
    const at = this.along(index - this.scroll);
    if (stand) { at.y = this.floor + this.plinth; return at; }
    at.y -= this.sag(index);
    return at;
  }
  private turned(d: number, stand: boolean) { return stand && this.mode === 'rack' ? this.yaw(d) * .35 : this.yaw(d); }
  private yaw(d: number) { return this.mode === 'solo' ? this.spin : (this.calm ? 0 : .1) - clamp(d, -1, 1.4) * .92; }

  // Which piece is under a point given in −1…1 screen coordinates, and where on it.
  pick(x: number, y: number): { index: number; u: number; v: number } | undefined {
    let best: { index: number; u: number; v: number; far: number } | undefined;
    this.items.forEach((item, index) => {
      const cloth = this.hung.get(item.id)?.cloth;
      if (!cloth || Math.abs(index - this.scroll) > 3) return;
      for (let i = 0; i < cloth.position.length; i += 3) {
        const depth = (EYE - cloth.position[i + 2]) / EYE, dx = cloth.position[i] * this.zoom / depth - x, dy = cloth.position[i + 1] * this.zoom / this.halfHeight / depth - y, far = Math.hypot(dx, dy * this.halfHeight);
        if (far < .12 * this.zoom && (!best || far < best.far)) best = { index, far, u: i / 3 % COLS / (COLS - 1), v: Math.floor(i / 3 / COLS) / (ROWS - 1) };
      }
    });
    return best;
  }

  private piece(item: Garment): Hung {
    const key = [item.image, item.art, item.secondImage, item.preferredAngle, item.cutout, item.studio, item.color, item.subtype, item.category, item.brush?.length].join('|');
    const known = this.hung.get(item.id);
    if (known?.key === key) return known;
    const entry: Hung = { key };
    this.hung.set(item.id, entry);
    loadTexture(this.gl, item).then(picture => {
      if (this.closed) return;
      const { gl } = this;
      if (!picture.drawn && item.brush?.length && !(item.category === 'Ayakkabılar' && item.preferredAngle === 'second')) {
        entry.mask = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, entry.mask);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 200, 240, 0, gl.RGBA, gl.UNSIGNED_BYTE, eraseMask(item.brush));
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
      }
      entry.picture = picture; entry.cloth = new Cloth(hangFor(item, picture).shape);
      this.onDirty?.();
    }).catch(() => { entry.failed = true; });
    return entry;
  }
  private forgetFar() {
    if (this.hung.size <= 14) return;
    for (const [id, entry] of this.hung) {
      const index = this.items.findIndex(item => item.id === id);
      if (index >= 0 && Math.abs(index - this.scroll) < 5) continue;
      if (entry.picture && !entry.picture.drawn) this.gl.deleteTexture(entry.picture.texture);
      if (entry.mask) this.gl.deleteTexture(entry.mask);
      this.hung.delete(id);
    }
  }

  // Draws one frame. Returns false once everything has come to rest, so the loop can stop.
  frame(seconds: number): boolean {
    const { gl } = this, dt = clamp(seconds, .001, .05);
    if (!this.dragging) {
      if (this.calm) { this.scroll = this.goal; this.speed = 0; }
      for (let i = 0; i < 4; i++) { this.speed += ((this.goal - this.scroll) * 58 - this.speed * 12.5) * dt / 4; this.scroll += this.speed * dt / 4; }
    }
    if (this.calm) this.spin = this.spinGoal;
    for (let i = 0; i < 4; i++) { this.spinSpeed += ((this.spinGoal - this.spin) * 40 - this.spinSpeed * 9) * dt / 4; this.spin += this.spinSpeed * dt / 4; }
    const index = clamp(Math.round(this.scroll), 0, Math.max(0, this.items.length - 1));
    if (index !== this.lastIndex) { this.lastIndex = index; this.onIndex?.(index); }

    const half = this.halfHeight, size = this.size, view: [number, number, number, number] = [1, 1 / half, EYE, this.zoom];
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clear(gl.COLOR_BUFFER_BIT);
    const reach = this.mode === 'solo' ? 1 : 3, first = Math.max(0, Math.ceil(this.scroll - 1.2)), lastSeen = Math.min(this.items.length - 1, Math.floor(this.scroll + reach));
    const dips: Vec[] = []; let lively = 0, waiting = false;
    for (let i = first; i <= lastSeen; i++) {
      const entry = this.piece(this.items[i]), stand = stands(this.items[i]), hook = this.hold(i, stand);
      if (!entry.cloth) { waiting ||= !entry.failed; continue; }
      lively = Math.max(lively, entry.cloth.update(dt, hook, this.turned(i - this.scroll, stand), size, i === index ? this.grab : undefined, this.calm));
      if (!stand) dips[i] = entry.cloth.dip;
    }
    if (this.items.some(item => !stands(item))) this.line(view, dips);
    for (let i = lastSeen; i >= first; i--) this.garment(view, this.items[i], i);
    gl.flush(); gl.endFrameEXP();
    this.forgetFar();
    return this.dragging || !!this.grab || lively > .03 || Math.abs(this.goal - this.scroll) > .001 || Math.abs(this.speed) > .002 || Math.abs(this.spinGoal - this.spin) > .002;
  }
  // The line drops between the pieces that hang from it and runs smoothly past those that stand.
  private sag(position: number) {
    const end = this.items.length, gap = (i: number) => i > -4 && i < end + 4 && end > 0 && stands(this.items[clamp(i, 0, end - 1)]);
    let from = Math.floor(position), to = from + 1;
    while (gap(from)) from--;
    while (gap(to)) to++;
    const part = (position - from) / (to - from);
    return this.stage.sag * 4 * part * (1 - part);
  }

  private line(view: number[], dips: Vec[]) {
    const points: Vec[] = [];
    for (let d = -1.7; d <= 4.2; d += .07) {
      const at = this.along(d), position = d + this.scroll, low = Math.floor(position), part = position - low, a = dips[low], b = dips[low + 1];
      at.y -= this.sag(position);
      for (const axis of ['x', 'y', 'z'] as const) at[axis] += (a?.[axis] ?? 0) * (1 - part) + (b?.[axis] ?? 0) * part;
      points.push(at);
    }
    this.stroke(view, points, this.stage.width * (this.mode === 'solo' ? 1.15 : 1), this.stage.line);
  }
  // A ribbon that always faces the viewer, shaded across its width so it reads as round.
  private stroke(view: number[], points: Vec[], width: number, color: string) {
    const data: number[] = [];
    points.forEach((point, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], length = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / length * width, ny = (b.x - a.x) / length * width;
      data.push(point.x + nx, point.y + ny, point.z, 0, -1, point.x - nx, point.y - ny, point.z, 0, 1);
    });
    this.strip(view, data, [...rgb(color), 1], false);
  }
  private strip(view: number[], data: number[], color: number[], soft: boolean) {
    const { gl } = this;
    gl.useProgram(this.lines);
    gl.uniform4f(this.places['line-view'], view[0], view[1], view[2], view[3]); gl.uniform4f(this.places['line-color'], color[0], color[1], color[2], color[3]); gl.uniform1f(this.places['line-soft'], soft ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.line); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    this.attribute(this.lines, 'position', 3, 20, 0); this.attribute(this.lines, 'uv', 2, 20, 12);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, data.length / 5);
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
    this.strip(view, side, [...rgb(this.stage.plinth), 1], false); this.strip(view, top, [...rgb(this.stage.plinth), 1], false); this.strip(view, shade, [...rgb(this.stage.ink), .4], true);
  }
  private attribute(owner: WebGLProgram, name: string, count: number, stride = 0, offset = 0) {
    const place = this.gl.getAttribLocation(owner, name);
    this.gl.enableVertexAttribArray(place); this.gl.vertexAttribPointer(place, count, this.gl.FLOAT, false, stride, offset);
  }

  private garment(view: number[], item: Garment, index: number) {
    const entry = this.hung.get(item.id);
    if (!entry?.cloth || !entry.picture) return;
    const { gl } = this, { cloth, picture } = entry, size = this.size, { strings, stand } = hangFor(item, picture), yaw = this.turned(index - this.scroll, !!stand);
    const hook = this.hold(index, !!stand), base = { ...hook }; hook.x += cloth.dip.x; hook.y += cloth.dip.y; hook.z += cloth.dip.z;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(cloth.roll), sr = Math.sin(cloth.roll);
    const place = ([x, y]: [number, number]): Vec => { const turned = (x * cr - y * sr) * size; return { x: hook.x + turned * cy, y: hook.y + (x * sr + y * cr) * size, z: hook.z - turned * sy }; };

    // The shadow follows the hem and spreads as the piece is lifted.
    const last = (ROWS - 1) * COLS * 3, hem = { x: (cloth.position[last] + cloth.position[last + (COLS - 1) * 3]) / 2, z: (cloth.position[last + 2] + cloth.position[last + (COLS - 1) * 3 + 2]) / 2 };
    const floor = this.floor, wide = (.16 + .4 * Math.abs(cy)) * size, tall = .075 * size, shadow: number[] = [];
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shadow.push((stand ? base.x : hem.x) + x * wide * (stand ? 1.3 : 1), floor + y * tall, stand ? base.z : hem.z, x, y);
    this.strip(view, shadow, [...rgb(this.stage.ink), .34], true);
    if (stand) this.block(view, base, cloth.shape.width * size * .5 + .1);
    for (const string of strings) this.stroke(view, string.points.map(place), string.width * size, this.stage.hanger);

    gl.useProgram(this.cloths);
    gl.uniform4f(this.places.view, view[0], view[1], view[2], view[3]);
    gl.uniform3f(this.places.color, ...rgb(item.color));
    const framed = isFramed(item, picture), box = Math.min(1, 1.2 * picture.aspect);
    gl.uniform4f(this.places.look, picture.drawn ? 1 : 0, cloth.shape.stiff ? 0 : picture.drawn ? .3 : framed ? .1 : .16, framed ? 1 : 0, entry.mask ? 1 : 0);
    // Photo box used by the brush: the photo is centred inside 1000×1200.
    gl.uniform4f(this.places.fit, box, box / picture.aspect / 1.2, picture.aspect, stand ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture.texture); gl.uniform1i(this.places.art, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, entry.mask ?? picture.texture); gl.uniform1i(this.places.erased, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.position); gl.bufferData(gl.ARRAY_BUFFER, cloth.position, gl.DYNAMIC_DRAW); this.attribute(this.cloths, 'position', 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.normal); gl.bufferData(gl.ARRAY_BUFFER, cloth.normal, gl.DYNAMIC_DRAW); this.attribute(this.cloths, 'normal', 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.uv); this.attribute(this.cloths, 'uv', 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.index); gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
  }
}
