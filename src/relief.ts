// Gives a cut-out picture of something solid, such as a shoe, the round body its outline suggests.
// Seen from the front nothing moves: every point keeps its place in the picture and only gains depth.
export const ACROSS = 73, DOWN = 49;
/** Depth per grid point, 0 far outside the outline and up to 1, from an alpha map with row 0 at the top. */
export function reliefFrom(alpha: ArrayLike<number>, width: number, height: number, aspect: number): Float32Array {
  // The outline blurred widely, twice: thick in the middle, thin towards the edge, and without a single step.
  // A step in depth would make the edge of the picture ripple when it turns.
  let smooth = Float32Array.from({ length: width * height }, (_, i) => alpha[i] > 110 ? 1 : 0);
  const across = Math.round(width * .085), down = Math.max(1, Math.round(height * .085 * aspect));
  for (let pass = 0; pass < 3; pass++) { smooth = blur(smooth, width, height, across, 1); smooth = blur(smooth, height, width, down, width); }
  let most = .001;
  for (const value of smooth) most = Math.max(most, value);
  for (let i = 0; i < smooth.length; i++) smooth[i] /= most;
  const grid = new Float32Array(ACROSS * DOWN);
  for (let r = 0; r < DOWN; r++) for (let c = 0; c < ACROSS; c++) {
    const x = c / (ACROSS - 1) * (width - 1), y = r / (DOWN - 1) * (height - 1), x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(width - 1, x0 + 1), y1 = Math.min(height - 1, y0 + 1), a = x - x0, b = y - y0;
    grid[r * ACROSS + c] = (smooth[y0 * width + x0] * (1 - a) + smooth[y0 * width + x1] * a) * (1 - b) + (smooth[y1 * width + x0] * (1 - a) + smooth[y1 * width + x1] * a) * b;
  }
  return grid;
}
/** Position, normal and picture place of every grid point, for a piece of this size with its base at y = 0. */
export function reliefMesh(depth: Float32Array, width: number, height: number, top: number, thick: number): Float32Array {
  const data = new Float32Array(ACROSS * DOWN * 8), at = (r: number, c: number) => depth[Math.max(0, Math.min(DOWN - 1, r)) * ACROSS + Math.max(0, Math.min(ACROSS - 1, c))] * thick;
  for (let r = 0; r < DOWN; r++) for (let c = 0; c < ACROSS; c++) {
    const nx = -(at(r, c + 1) - at(r, c - 1)) / (2 * width / (ACROSS - 1)), ny = (at(r + 1, c) - at(r - 1, c)) / (2 * height / (DOWN - 1)), length = Math.hypot(nx, ny, 1);
    data.set([(c / (ACROSS - 1) - .5) * width, top - r / (DOWN - 1) * height, at(r, c), nx / length, ny / length, 1 / length, c / (ACROSS - 1), r / (DOWN - 1)], (r * ACROSS + c) * 8);
  }
  return data;
}
/** Triangles column by column, so the far side can be drawn before the near side. */
export function reliefIndex(fromRight: boolean): Uint16Array {
  const index: number[] = [];
  for (let step = 1; step < ACROSS; step++) { const c = fromRight ? ACROSS - step : step; for (let r = 1; r < DOWN; r++) { const i = r * ACROSS + c; index.push(i - ACROSS - 1, i - 1, i - ACROSS, i - ACROSS, i - 1, i); } }
  return new Uint16Array(index);
}
// A running average along rows, or along columns when the step from one point to the next is a whole row. The last row goes on
// below the picture: a shoe is as wide on the floor as above it.
function blur(from: Float32Array, length: number, lines: number, radius: number, step: number): Float32Array<ArrayBuffer> {
  const to = new Float32Array(from.length), next = step === 1 ? length : 1;
  for (let line = 0; line < lines; line++) {
    const at = (i: number) => i < 0 || (i >= length && step === 1) ? 0 : from[line * next + Math.min(i, length - 1) * step];
    let sum = 0;
    for (let i = -radius; i <= radius; i++) sum += at(i);
    for (let i = 0; i < length; i++) { to[line * next + i * step] = sum / (2 * radius + 1); sum += at(i + radius + 1) - at(i - radius); }
  }
  return to;
}
