export const DAY_MINUTES = 1440;
export const wrap = (minutes: number) => ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
export const toMinutes = (time: string) => { const [hour, minute] = time.split(':').map(Number); return wrap(hour * 60 + minute); };
export const toTime = (minutes: number) => { const value = wrap(Math.round(minutes)); return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`; };
export const snapTo = (minutes: number, step: number) => Math.round(minutes / step) * step;

/** Degrees clockwise from twelve o'clock. */
export const angleAt = (x: number, y: number) => (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
/** The shortest way from one angle to another, −180…180. */
export const turn = (from: number, to: number) => ((to - from + 540) % 360) - 180;
export const handsAt = (minutes: number) => ({ hour: wrap(minutes) % 720 / 2, minute: wrap(minutes) % 60 * 6 });
/** The hand under the finger. The outer rim belongs to the minute hand, which is the longer one. */
export function handUnder(angle: number, reach: number, minutes: number): 'hour' | 'minute' {
  const { hour, minute } = handsAt(minutes), nearHour = Math.abs(turn(hour, angle)), nearMinute = Math.abs(turn(minute, angle));
  if (Math.abs(nearHour - nearMinute) < 14) return reach > .58 ? 'minute' : 'hour';
  return nearHour < nearMinute ? 'hour' : 'minute';
}
/** The hour whose number was tapped, in the half of the day that is showing. The minutes stay. */
export const tapHour = (angle: number, minutes: number) => (wrap(minutes) >= 720 ? 720 : 0) + Math.round(angle / 30) % 12 * 60 + wrap(minutes) % 60;
/** "4 saat 30 dakika" from one time to the next, over midnight when needed. */
export function lasting(from: string, to: string): string {
  const total = wrap(toMinutes(to) - toMinutes(from)) || DAY_MINUTES, hours = Math.floor(total / 60), rest = total % 60;
  return [hours && `${hours} saat`, rest && `${rest} dakika`].filter(Boolean).join(' ');
}
