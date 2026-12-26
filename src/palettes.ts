import type { Palette, Theme } from './theme';

// The colours a person can pick, apart from the style that sets the typeface and the shapes. Each is one calm family of tones.
export type ColorId = 'haki' | 'gece' | 'antrasit' | 'espresso' | 'bordo' | 'petrol' | 'pudra' | 'bebek' | 'lila' | 'mavi' | 'adacayi' | 'kum';
/** What the rail is made of. */
export const METAL = { brass: '#CBA468', steel: '#C3C8CC', black: '#4A4D50' };
type Seeds = { name: string; dark?: true; bg: string; ink: string; accent: string; second: string; wall: string; floor: string; detail: string; metal: keyof typeof METAL };
type Paint = Pick<Theme['stage'], 'wall' | 'floor' | 'ink' | 'shade' | 'detail' | 'line' | 'hanger' | 'plinth' | 'glow'>;
export type ColorSet = { id: ColorId; name: string; dark: boolean; colors: Palette; stage: Paint };

export function mix(a: string, b: string, part: number): string {
  return '#' + [1, 3, 5].map(i => { const from = parseInt(a.slice(i, i + 2), 16), to = parseInt(b.slice(i, i + 2), 16); return Math.round(from + (to - from) * part).toString(16).padStart(2, '0'); }).join('').toUpperCase();
}
const SEEDS: Record<ColorId, Seeds> = {
  // In the dark sets the wall is a middle tone, so black and white clothes both stand out from it.
  haki: { name: 'Koyu haki', dark: true, bg: '#23261B', ink: '#F1EFE2', accent: '#D3BE8A', second: '#B9C39A', wall: '#666B4D', floor: '#53583E', detail: '#7A7F60', metal: 'brass' },
  gece: { name: 'Gece laciverti', dark: true, bg: '#131B2E', ink: '#EDF1F8', accent: '#D9BD8C', second: '#A9BEDF', wall: '#475674', floor: '#37445F', detail: '#5B6B8C', metal: 'brass' },
  antrasit: { name: 'Antrasit', dark: true, bg: '#1E1F21', ink: '#F2F2F0', accent: '#E0B7A2', second: '#BFC4C6', wall: '#66696D', floor: '#54575B', detail: '#7C8084', metal: 'steel' },
  espresso: { name: 'Espresso', dark: true, bg: '#271D18', ink: '#F5ECE2', accent: '#E2B58C', second: '#CDBBA2', wall: '#7A6152', floor: '#645045', detail: '#907666', metal: 'brass' },
  bordo: { name: 'Koyu bordo', dark: true, bg: '#2B151C', ink: '#F8ECEC', accent: '#EBB0AE', second: '#D9BBA8', wall: '#804E5A', floor: '#693E49', detail: '#96636F', metal: 'brass' },
  petrol: { name: 'Koyu petrol', dark: true, bg: '#112627', ink: '#EAF3F0', accent: '#EBBE9B', second: '#A5CDC3', wall: '#457071', floor: '#365B5C', detail: '#5A8686', metal: 'steel' },
  pudra: { name: 'Pudra pembesi', bg: '#FAF0EC', ink: '#4A2E30', accent: '#97463F', second: '#7E5450', wall: '#ECCBC3', floor: '#E0B7AF', detail: '#F5DFD9', metal: 'brass' },
  bebek: { name: 'Bebek pembesi', bg: '#FFF2F6', ink: '#4B2437', accent: '#A93A66', second: '#86506A', wall: '#FBD0DE', floor: '#F5B9CD', detail: '#FFE6EE', metal: 'steel' },
  lila: { name: 'Lila', bg: '#F5F1FB', ink: '#2E2843', accent: '#694F9F', second: '#5A5480', wall: '#D8CAF0', floor: '#C6B5E4', detail: '#ECE4F9', metal: 'steel' },
  mavi: { name: 'Bebek mavisi', bg: '#EFF6FC', ink: '#1F3550', accent: '#2F6296', second: '#4A6480', wall: '#C1DCF2', floor: '#A9CBE7', detail: '#E1EFFA', metal: 'steel' },
  adacayi: { name: 'Adaçayı', bg: '#F1F5EC', ink: '#26352A', accent: '#46684C', second: '#566648', wall: '#C5D6BC', floor: '#B0C5A6', detail: '#DEE8D7', metal: 'black' },
  kum: { name: 'Kum beji', bg: '#F8F2E7', ink: '#3B3022', accent: '#875327', second: '#6C5D43', wall: '#E6D3B1', floor: '#D8C099', detail: '#F2E6CF', metal: 'black' },
};
function build(id: ColorId): ColorSet {
  const { name, dark = false, bg, ink, accent, second, wall, floor, detail, metal } = SEEDS[id], on = (part: number) => dark ? mix(bg, ink, part) : mix(bg, wall, part * 4);
  const panel = on(.065);
  return { id, name, dark, colors: {
    bg, ink, muted: mix(ink, bg, dark ? .3 : .24), line: on(dark ? .15 : .13), coral: accent, green: second, pale: on(.09),
    // What stands on a filled button: the page itself in the dark, white in the light.
    white: dark ? bg : '#FFFFFF',
    field: dark ? on(.1) : '#FFFFFF', track: dark ? mix(second, bg, .45) : second, thumb: '#FFFFFF',
    warningBg: dark ? '#4A2622' : '#F9E2DC', warningText: dark ? '#FFC2B5' : '#A6322A',
    warmPanel: panel, accentPanel: mix(bg, accent, .1), softPanel: dark ? on(.035) : mix(bg, '#FFFFFF', .6), panel, cardPanel: panel, navActive: mix(bg, accent, dark ? .2 : .13),
    rail: dark ? on(.42) : mix(floor, ink, .12), scrim: dark ? '#000000A6' : `${ink}66`, hairline: dark ? '#FFFFFF14' : '#00000012', hairlineStrong: dark ? '#FFFFFF22' : '#00000018',
    tile: dark ? mix(wall, '#FFFFFF', .72) : bg, shadow: dark ? '#000000' : ink,
  }, stage: { wall, floor, detail, ink: dark ? '#FFFFFF' : ink, shade: dark ? mix(bg, '#000000', .5) : ink, line: METAL[metal], hanger: dark ? '#E6D3B8' : '#7A5A3C', plinth: dark ? mix(wall, '#FFFFFF', .8) : mix(bg, '#FFFFFF', .5), glow: dark ? .14 : .5 } };
}
export const COLORS = Object.fromEntries(Object.keys(SEEDS).map(id => [id, build(id as ColorId)])) as Record<ColorId, ColorSet>;
const DARK: ColorId[] = ['haki', 'gece', 'antrasit', 'espresso', 'bordo', 'petrol'], ROSY: ColorId[] = ['pudra', 'bebek', 'lila'], REST: ColorId[] = ['mavi', 'adacayi', 'kum'];
/** Every colour for everyone; only the order follows the person. */
export const colorOrder = (women: boolean): ColorId[] => women ? [...ROSY, ...DARK, ...REST] : [...DARK, ...REST, ...ROSY];
