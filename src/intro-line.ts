// The welcome screens are held together by one unbroken metal line. It is the wardrobe rail on the first page, carries
// the outfit on the second, circles the plate and then the day, and ends as a clothes hanger. A light runs along it.
export type Point = { x: number; y: number };
export type Frame = { /** Width of one page. */ width: number; /** The scene lies between these two heights. */ top: number; bottom: number };
export const PAGES = 5;
export const PLATE = 2, DAY = 3;
/** Where the light stands on the two circles, in degrees from the top. */
export const PLATE_REST = 245, DAY_REST = 348;

const STEP = 3;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
// A smooth curve through the given points (centripetal enough for our gentle bends).
function through(list: Point[]): Point[] {
  const all: Point[] = [];
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[Math.max(0, i - 1)], b = list[i], c = list[i + 1], d = list[Math.min(list.length - 1, i + 2)], count = Math.max(2, Math.ceil(gap(b, c) / STEP));
    const at = (t: number, p: number, q: number, r: number, s: number) => .5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
    for (let k = 0; k < count; k++) all.push({ x: at(k / count, a.x, b.x, c.x, d.x), y: at(k / count, a.y, b.y, c.y, d.y) });
  }
  return [...all, list[list.length - 1]];
}

export function introLine({ width, top, bottom }: Frame) {
  const depth = bottom - top, p = (x: number, y: number): Point => ({ x: x * width, y: top + y * depth });
  const radius = Math.min(width * .285, depth * .36), centre = (page: number) => p(page + .5, .5), crown = (page: number): Point => ({ x: centre(page).x, y: centre(page).y - radius });
  const circle = (page: number) => Array.from({ length: 121 }, (_, i) => { const turn = i / 120 * Math.PI * 2, c = centre(page); return { x: c.x + Math.sin(turn) * radius, y: c.y - Math.cos(turn) * radius }; });
  // Level just before and after a circle, so the line runs into it and out of it without a corner.
  const level = (page: number, side: number): Point => ({ x: crown(page).x + side * radius * .42, y: crown(page).y });
  const lift = (page: number): Point => ({ x: crown(page).x - radius * .5, y: crown(page).y - radius * .05 });
  const hook = [p(4.5, .2), p(4.5, .135), p(4.536, .1), p(4.54, .045), p(4.5, .015), p(4.458, .04)];
  const parts = [
    through([p(-.12, .235), p(0, .215), p(.5, .135), p(1, .07), p(1.5, .045), p(1.86, .075), lift(PLATE), crown(PLATE)]),
    circle(PLATE),
    through([crown(PLATE), level(PLATE, 1), { x: 3 * width, y: crown(PLATE).y + depth * .06 }, lift(DAY), crown(DAY)]),
    circle(DAY),
    through([crown(DAY), level(DAY, 1), p(4.0, .3), p(4.12, .395), p(4.17, .385), p(4.3, .3), p(4.46, .215), p(4.5, .2)]),
    through(hook), through([...hook].reverse()),
    through([p(4.5, .2), p(4.54, .215), p(4.7, .3), p(4.83, .385), p(4.85, .415), p(4.82, .43), p(4.5, .43), p(4.18, .43), p(4.15, .415), p(4.17, .385)]),
  ];
  const points = parts.flatMap((part, i) => i ? part.slice(1) : part), starts = parts.map((_, i) => parts.slice(0, i).reduce((sum, part) => sum + part.length - 1, 0));
  const far: number[] = [0]; for (let i = 1; i < points.length; i++) far.push(far[i - 1] + gap(points[i - 1], points[i]));
  const reach = (index: number) => far[Math.min(points.length - 1, Math.round(index))];
  const nearest = (x: number) => far[points.findIndex(point => point.x >= x * width)];
  const onCircle = (part: number, degrees: number) => reach(starts[part] + degrees / 3);
  /** How far along the line the light stands on each page. */
  const rests = [nearest(.63), nearest(1.44), onCircle(1, PLATE_REST), onCircle(3, DAY_REST), reach(starts[6])];
  function place(distance: number): Point {
    let low = 0, high = far.length - 1;
    while (high - low > 1) { const middle = (low + high) >> 1; if (far[middle] <= distance) low = middle; else high = middle; }
    const part = Math.min(1, Math.max(0, (distance - far[low]) / (far[high] - far[low] || 1)));
    return { x: points[low].x + (points[high].x - points[low].x) * part, y: points[low].y + (points[high].y - points[low].y) * part };
  }
  /** Where the light is on the screen while the pages stand at `at`, which may be between two pages. */
  function light(at: number): Point {
    const page = Math.min(PAGES - 2, Math.max(0, Math.floor(at))), spot = place(rests[page] + (rests[page + 1] - rests[page]) * (at - page));
    return { x: spot.x - at * width, y: spot.y };
  }
  /** The page position at which the light reaches this many degrees of a circle. */
  function passes(page: typeof PLATE | typeof DAY, degrees: number): number {
    const before = rests[page - 1], here = onCircle(page === PLATE ? 1 : 3, degrees);
    return here <= rests[page] ? page - 1 + (here - before) / (rests[page] - before) : page + (here - rests[page]) / (rests[page + 1] - rests[page]);
  }
  /** Height of the line over the first two pages, where clothes hang from it. `x` counts in pages. */
  function height(x: number): number {
    const i = points.findIndex(point => point.x >= x * width);
    if (i <= 0) return points[Math.max(0, i)].y;
    const a = points[i - 1], b = points[i];
    return a.y + (b.y - a.y) * (x * width - a.x) / (b.x - a.x || 1);
  }
  /** The piece of the line that one page draws. Neighbours overlap a little, so no seam shows. */
  function draw(page: number): string {
    const from = points.findIndex(point => point.x >= page * width - 8), end = points.findIndex(point => point.x > (page + 1) * width + 8);
    return points.slice(Math.max(0, from), end < 0 ? undefined : end).map(({ x, y }, i) => `${i ? 'L' : 'M'}${(x - page * width).toFixed(1)} ${y.toFixed(1)}`).join('');
  }
  return { points, radius, centre: { x: width / 2, y: centre(0).y }, light, passes, height, draw, depth };
}
