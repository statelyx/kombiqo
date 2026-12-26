import type { Vec } from './cloth';

const TURN = .055, HEM = .05;
const clamp = (value: number, reach: number) => Math.max(-reach, Math.min(reach, value));
/**
 * How a piece on the rail moves along with its hanger: two damped springs, one for the hanger and a slower one for the hem.
 * Worked out from the time that has passed, so it runs equally smooth on a 60 Hz and on a 120 Hz screen.
 */
export class Sway {
  roll = 0; hem = 0;
  private rollSpeed = 0; private hemSpeed = 0; private x?: number; private speed = 0;

  /** Moves on and returns how lively it still is. */
  update(seconds: number, at: Vec, calm = false): number {
    if (this.x === undefined || calm) { this.x = at.x; this.speed = 0; if (calm) { this.roll = this.hem = this.rollSpeed = this.hemSpeed = 0; } return 0; }
    // A finger moves in small jumps; the clothes only follow its average speed.
    this.speed += ((at.x - this.x) / seconds - this.speed) * (1 - Math.exp(-seconds * 22)); this.x = at.x;
    const steps = Math.max(1, Math.ceil(seconds * 130)), dt = seconds / steps, roll = clamp(-this.speed * .02, TURN), hem = clamp(-this.speed * .022, HEM);
    for (let i = 0; i < steps; i++) {
      this.rollSpeed += ((roll - this.roll) * 95 - this.rollSpeed * 11) * dt; this.roll += this.rollSpeed * dt;
      this.hemSpeed += ((hem - this.hem) * 60 - this.hemSpeed * 7.5) * dt; this.hem += this.hemSpeed * dt;
    }
    return Math.max(Math.abs(this.rollSpeed), Math.abs(this.hemSpeed), Math.abs(this.roll), Math.abs(this.hem));
  }
}
