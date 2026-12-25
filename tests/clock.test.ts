import { describe, expect, it } from 'vitest';
import { angleAt, handsAt, handUnder, lasting, tapHour, toMinutes, toTime, turn, wrap } from '../src/clock-math';

describe('clock', () => {
  it('reads and writes every five minutes of a day', () => { for (let m = 0; m < 1440; m += 5) expect(toMinutes(toTime(m))).toBe(m); expect(toTime(1440)).toBe('00:00'); expect(toTime(-15)).toBe('23:45'); });
  it('measures angles clockwise from twelve', () => { expect(angleAt(0, -1)).toBe(0); expect(angleAt(1, 0)).toBe(90); expect(angleAt(0, 1)).toBe(180); expect(turn(350, 10)).toBe(20); expect(turn(10, 350)).toBe(-20); });
  it('keeps the hands geared', () => { expect(handsAt(toMinutes('15:30'))).toEqual({ hour: 105, minute: 180 }); });
  it('takes the hand nearest to the finger, the longer one at the rim', () => {
    expect(handUnder(92, .5, toMinutes('15:00'))).toBe('hour'); expect(handUnder(2, .5, toMinutes('15:00'))).toBe('minute');
    expect(handUnder(0, .8, 0)).toBe('minute'); expect(handUnder(0, .3, 0)).toBe('hour');
  });
  it('sets any hour of the day by a tap', () => { expect(toTime(tapHour(210, toMinutes('19:30')))).toBe('19:30'); expect(toTime(tapHour(90, toMinutes('19:30')))).toBe('15:30'); expect(toTime(tapHour(359, toMinutes('09:00')))).toBe('00:00'); });
  it('says how long a plan lasts, also over midnight', () => { expect(lasting('19:00', '23:30')).toBe('4 saat 30 dakika'); expect(lasting('22:00', '01:00')).toBe('3 saat'); expect(wrap(-1)).toBe(1439); });
});
