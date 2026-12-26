const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
/** How far a finger moves for one piece, as a share of the stage's width. */
export const PER_PIECE = .62;
const FURTHEST = 3, FLICK = 1.1;

/** Where a swipe comes to rest: on the piece in front, or up to three further when it was quick. Never behind the way it went. */
export function landing(scroll: number, speed: number, last: number): number {
  let goal = Math.round(scroll);
  if (speed > FLICK) goal = Math.max(Math.round(scroll + Math.min(FURTHEST, speed * .14)), Math.ceil(scroll - .1));
  if (speed < -FLICK) goal = Math.min(Math.round(scroll - Math.min(FURTHEST, -speed * .14)), Math.floor(scroll + .1));
  return clamp(goal, 0, Math.max(0, last));
}

/** The place along the rail, counted in pieces: under a finger, on its way to a piece, or at rest. */
export class Glide {
  scroll = 0; goal = 0; speed = 0; dragging = false;
  private finger = 0;

  /** Goes there at once. */
  put(index: number) { this.scroll = this.goal = this.finger = index; this.speed = 0; }
  /** The pieces were renumbered: everything moves along, so nothing moves on the screen. */
  shift(by: number) { this.scroll += by; this.goal += by; this.finger += by; }
  drag(to: number) { if (!this.dragging) { this.dragging = true; this.speed = 0; } this.finger = to; }
  /** Lets go with the speed the finger had, in pieces a second. */
  release(speed: number) { if (this.dragging) this.speed = clamp(speed, -14, 14); this.dragging = false; }
  step(dt: number, calm = false) {
    if (this.dragging) {
      const next = this.scroll + (this.finger - this.scroll) * (1 - Math.exp(-dt * 48));
      this.speed = (next - this.scroll) / dt; this.scroll = next;
      return;
    }
    if (calm) { this.scroll = this.goal; this.speed = 0; return; }
    // A spring worked out exactly for the time that has passed. It only ever moves towards its goal and cannot run past it:
    // a speed the way is too short for would carry the row on and then back again.
    const pull = Math.abs(this.goal - this.scroll) > 1.5 ? 6 : 8.5, off = this.scroll - this.goal;
    this.speed = off < 0 ? clamp(this.speed, 0, -pull * off) : clamp(this.speed, -pull * off, 0);
    const push = this.speed + pull * off, fade = Math.exp(-pull * dt);
    this.scroll = this.goal + (off + push * dt) * fade; this.speed = (this.speed - pull * push * dt) * fade;
  }
  get busy() { return this.dragging ? Math.abs(this.finger - this.scroll) > .0005 : Math.abs(this.goal - this.scroll) > .0006 || Math.abs(this.speed) > .003; }
}
