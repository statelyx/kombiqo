import { Platform } from 'react-native';
import type { Style } from './domain';
import { COLORS, ColorId } from './palettes';

const GEORGIA = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

const base = {
  bg: '#F8F6F1', ink: '#282F29', muted: '#62665D', line: '#E6E5DD',
  coral: '#A84A32', pale: '#EEECE3', green: '#5C6852',
  // Text and icons placed on ink, coral or green.
  white: '#FFFFFF',
  field: '#FFFFFF', track: '#5C6852', thumb: '#FFFFFF',
  warningBg: '#F7E6DF', warningText: '#AF382E',
  warmPanel: '#F0ECE2', accentPanel: '#F0E8DE', softPanel: '#FAF6EE',
  panel: '#F0EFE7', cardPanel: '#F0EDE4', navActive: '#F0E4DA',
  rail: '#BFBEB0', scrim: '#17201966', hairline: '#00000012', hairlineStrong: '#00000018',
  // Garments always sit on `tile`, so black clothes stay visible in the dark colours.
  tile: '#F8F6F1', shadow: '#282F29',
};
export type Palette = typeof base;
export type Pattern = 'stüdyo' | 'boşluk' | 'rampa' | 'çizgili' | 'kort' | 'perde';
export type Theme = {
  dark: boolean; colors: Palette;
  // Headline typeface, its optical size, tracking and line height; `round` scales every corner.
  type: { display: string; size: number; tracking: number; leading: number; round: number };
  // The hanging line of the wardrobe. `sag` is how far it drops between two hangers, 0 is a rigid rod. Shoes and bags stand on the `plinth`.
  stage: { wall: string; floor: string; ink: string; /** Shadows on the floor. */ shade: string; /** How bright the light on the wall is. */ glow: number; detail: string; pattern: Pattern; line: string; width: number; sag: number; hanger: string; plinth: string };
  note: string;
};

const KOMBIQO: Theme = {
  dark: false, colors: base, note: 'Krem, sıcak ve sakin',
  type: { display: GEORGIA, size: 1, tracking: -1, leading: 1.25, round: 1 },
  stage: { wall: '#EFE8DA', floor: '#E4DAC7', ink: '#282F29', shade: '#282F29', glow: .5, detail: '#D6CBB6', pattern: 'stüdyo', line: '#BE6A50', width: .016, sag: .07, hanger: '#8A6B4A', plinth: '#F6F1E7' },
};

export const THEMES: Record<Style, Theme> = {
  Minimal: {
    dark: false, note: 'Yulaf, adaçayı, sessiz',
    type: { display: 'HankenGrotesk_300Light', size: .97, tracking: -1.2, leading: 1.2, round: .25 },
    colors: { ...base, bg: '#F8F8F5', ink: '#23292A', muted: '#5C6462', line: '#E3E5DF', coral: '#48645A', pale: '#ECEEE8', green: '#54605C', track: '#54605C', warmPanel: '#F0F1EC', accentPanel: '#E9EEE8', softPanel: '#F8F8F5', panel: '#F0F1EC', cardPanel: '#F0F1EC', navActive: '#E0E8E1', rail: '#B7BFB8', scrim: '#23292A66', tile: '#F8F8F5', shadow: '#23292A' },
    stage: { wall: '#E3E9E1', floor: '#D3DBD1', ink: '#23292A', shade: '#23292A', glow: .5, detail: '#C5CFC4', pattern: 'boşluk', line: '#8FA096', width: .011, sag: 0, hanger: '#5B6165', plinth: '#F8F9F5' },
  },
  'Sokak stili': {
    dark: false, note: 'Lila, buz mavisi, kalın',
    type: { display: 'ArchivoBlack_400Regular', size: .86, tracking: -1, leading: 1.18, round: .7 },
    colors: { ...base, bg: '#F6F4FA', ink: '#2A2838', muted: '#5F5C72', line: '#E2DDEC', coral: '#65529A', pale: '#EAE5F3', green: '#4F5B7E', track: '#4F5B7E', warmPanel: '#EFEBF6', accentPanel: '#ECE4F4', softPanel: '#FBFAFD', panel: '#EEEAF5', cardPanel: '#EEEAF5', navActive: '#E2D9F2', rail: '#BDB4D2', scrim: '#2A283866', tile: '#F6F4FA', shadow: '#2A2838' },
    stage: { wall: '#D9D0EC', floor: '#C3D3E8', ink: '#2A2838', shade: '#2A2838', glow: .5, detail: '#EDE8F7', pattern: 'rampa', line: '#6E5FA3', width: .022, sag: .15, hanger: '#2A2838', plinth: '#F8F6FC' },
  },
  Klasik: {
    dark: false, note: 'Pudra mavisi, gül kurusu, gömleklik çizgi',
    type: { display: 'LibreCaslonText_400Regular', size: .9, tracking: -.8, leading: 1.3, round: .5 },
    colors: { ...base, bg: '#F5F7FA', ink: '#26334B', muted: '#586378', line: '#DDE4EC', coral: '#8A4256', pale: '#E7EDF4', green: '#466080', track: '#466080', warmPanel: '#EAF0F6', accentPanel: '#F3E8EC', softPanel: '#FAFBFD', panel: '#EBF0F6', cardPanel: '#EBF0F6', navActive: '#F0E1E6', rail: '#B1BECD', scrim: '#26334B66', tile: '#F5F7FA', shadow: '#26334B' },
    stage: { wall: '#DCE6F1', floor: '#C8D6E5', ink: '#26334B', shade: '#26334B', glow: .5, detail: '#F1F6FB', pattern: 'çizgili', line: '#C2A36B', width: .024, sag: 0, hanger: '#6B4326', plinth: '#F8FAFC' },
  },
  Sportif: {
    dark: false, note: 'Nane, şeftali, hızlı',
    type: { display: 'BarlowCondensed_700Bold_Italic', size: 1.2, tracking: -.6, leading: 1.2, round: .75 },
    colors: { ...base, bg: '#F4F9F6', ink: '#1D3A38', muted: '#4F6765', line: '#D9E7E1', coral: '#A44A2B', pale: '#E3F0EA', green: '#2F6A60', track: '#2F6A60', warmPanel: '#E8F2ED', accentPanel: '#FAEADF', softPanel: '#FAFCFB', panel: '#E9F3EE', cardPanel: '#E9F3EE', navActive: '#FBE5D8', rail: '#A9C6BC', scrim: '#1D3A3866', tile: '#F4F9F6', shadow: '#1D3A38' },
    stage: { wall: '#C9E6DB', floor: '#F5D3BD', ink: '#1D3A38', shade: '#1D3A38', glow: .5, detail: '#FDFEFD', pattern: 'kort', line: '#FDFEFD', width: .018, sag: .05, hanger: '#1D3A38', plinth: '#FBFDFC' },
  },
  Romantik: {
    dark: false, note: 'Pudra pembesi, krem, kurdele',
    type: { display: 'Cormorant_600SemiBold_Italic', size: 1.2, tracking: -.6, leading: 1.2, round: 1.35 },
    colors: { ...base, bg: '#FDF7F5', ink: '#4A2B36', muted: '#7B5B65', line: '#F2E2E0', coral: '#A5405F', pale: '#F9EAE8', green: '#855064', track: '#855064', warmPanel: '#FAEDEA', accentPanel: '#FBE7E7', softPanel: '#FFFBFA', panel: '#FAEEEC', cardPanel: '#FAEEEC', navActive: '#F9DFE3', rail: '#DDBCC0', scrim: '#4A2B3666', tile: '#FDF7F5', shadow: '#4A2B36' },
    stage: { wall: '#F7E0DE', floor: '#EECDCD', ink: '#4A2B36', shade: '#4A2B36', glow: .5, detail: '#EED2D1', pattern: 'perde', line: '#C9748A', width: .028, sag: .2, hanger: '#B98A5E', plinth: '#FFF7F5' },
  },
};
// Two styles are dark by themselves, so the choice does not start with six soft tones.
const OWN: Partial<Record<Style, ColorId>> = { 'Sokak stili': 'haki', Klasik: 'gece' };
const NOTES: Partial<Record<Style, string>> = { 'Sokak stili': 'Koyu haki, kalın', Klasik: 'Gece laciverti, pirinç, gömleklik çizgi' };
const made = new Map<string, Theme>();
/** A style gives the typeface, corners and room; the colour is its own, or the one the person picked. */
export function themeFor(design?: Style, color?: string): Theme {
  const shape = (design && THEMES[design]) || KOMBIQO, id = color && color in COLORS ? color as ColorId : design && OWN[design];
  if (!id) return shape;
  const key = `${design ?? ''}|${id}`, known = made.get(key);
  if (known) return known;
  const { dark, colors, stage } = COLORS[id], theme: Theme = { ...shape, dark, colors, stage: { ...shape.stage, ...stage }, note: (design && id === OWN[design] && NOTES[design]) || shape.note };
  made.set(key, theme);
  return theme;
}

// Single source for the look of the app. Import these instead of repeating values. They change in
// place when the user picks another style, so read them while rendering, never at module level.
export const C: Palette = { ...base };
export const T = {
  ...KOMBIQO.type,
  title: (size: number) => ({ fontFamily: T.display, fontSize: Math.round(size * T.size), lineHeight: Math.round(size * T.size * T.leading), letterSpacing: T.tracking * size / 32 }),
  r: (radius: number) => Math.round(radius * T.round),
};

/** The stage of the current design; read it while rendering, like C and T. */
export const STAGE: Theme['stage'] = { ...KOMBIQO.stage };

const refresh: (() => void)[] = [];
// A style sheet built from C and T that is rebuilt whenever the design changes.
export function themed<S extends object>(build: () => S): S {
  const sheet = { ...build() };
  refresh.push(() => Object.assign(sheet, build()));
  return sheet;
}
let current = KOMBIQO;
export function applyTheme(design?: Style, color?: string): Theme {
  const next = themeFor(design, color);
  if (next !== current) {
    current = next;
    Object.assign(C, next.colors); Object.assign(T, next.type); Object.assign(STAGE, next.stage);
    refresh.forEach(run => run());
  }
  return next;
}
