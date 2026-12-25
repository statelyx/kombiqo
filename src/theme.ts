import { Platform } from 'react-native';
import type { Style } from './domain';

const GEORGIA = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

const base = {
  bg: '#F8F6F1', ink: '#282F29', muted: '#62665D', line: '#E6E5DD',
  coral: '#A84A32', pale: '#EEECE3', green: '#5C6852',
  // Text and icons placed on ink, coral or green, and the background of inputs.
  white: '#FFFFFF',
  warningBg: '#F7E6DF', warningText: '#AF382E',
  warmPanel: '#F0ECE2', accentPanel: '#F0E8DE', softPanel: '#FAF6EE',
  panel: '#F0EFE7', cardPanel: '#F0EDE4', navActive: '#F0E4DA',
  rail: '#BFBEB0', scrim: '#17201966', hairline: '#00000012', hairlineStrong: '#00000018',
  // Garments always sit on `tile`, so dark clothes stay visible in the dark design.
  tile: '#F8F6F1', shadow: '#282F29',
};
export type Palette = typeof base;
export type Pattern = 'stüdyo' | 'boşluk' | 'şerit' | 'çizgili' | 'kort' | 'perde';
export type Theme = {
  dark: boolean; colors: Palette;
  // Headline typeface, its optical size, tracking and line height; `round` scales every corner.
  type: { display: string; size: number; tracking: number; leading: number; round: number };
  // The hanging line of the wardrobe. `sag` is how far it drops between two hangers, 0 is a rigid rod. Shoes and bags stand on the `plinth`.
  stage: { wall: string; floor: string; ink: string; detail: string; pattern: Pattern; line: string; width: number; sag: number; hanger: string; plinth: string };
  note: string;
};

const KOMBIQO: Theme = {
  dark: false, colors: base, note: 'Krem, sıcak ve sakin',
  type: { display: GEORGIA, size: 1, tracking: -1, leading: 1.25, round: 1 },
  stage: { wall: '#EAE4D7', floor: '#DED6C5', ink: '#282F29', detail: '#CFC5B1', pattern: 'stüdyo', line: '#A84A32', width: .016, sag: .07, hanger: '#8A6B4A', plinth: '#F6F1E7' },
};

export const THEMES: Record<Style, Theme> = {
  Minimal: {
    dark: false, note: 'Beyaz, ince, sessiz',
    type: { display: 'HankenGrotesk_300Light', size: .97, tracking: -1.2, leading: 1.2, round: .25 },
    colors: { ...base, bg: '#F8F9F9', ink: '#16181A', muted: '#5B6165', line: '#E1E4E5', coral: '#16181A', pale: '#ECEEEF', green: '#50575B', warmPanel: '#EFF1F1', accentPanel: '#ECEEEF', softPanel: '#F8F9F9', panel: '#F0F2F2', cardPanel: '#F0F2F2', navActive: '#E4E7E8', rail: '#B4BABD', scrim: '#16181A66', tile: '#F8F9F9', shadow: '#16181A' },
    stage: { wall: '#E9EBEC', floor: '#DCDFE0', ink: '#16181A', detail: '#CDD1D3', pattern: 'boşluk', line: '#8E9599', width: .011, sag: 0, hanger: '#5B6165', plinth: '#FAFBFB' },
  },
  'Sokak stili': {
    dark: true, note: 'Asfalt, taksi sarısı, kalın',
    type: { display: 'ArchivoBlack_400Regular', size: .86, tracking: -1, leading: 1.18, round: .45 },
    colors: { ...base, bg: '#1C1E22', ink: '#F3F1EA', muted: '#B1B2B0', line: '#383B41', coral: '#FFC629', pale: '#2D3036', green: '#D5D1C4', white: '#1C1E22', warningBg: '#4B2620', warningText: '#FFA08C', warmPanel: '#2A2D32', accentPanel: '#34322B', softPanel: '#1C1E22', panel: '#282B30', cardPanel: '#282B30', navActive: '#3D3828', rail: '#6D7077', scrim: '#000000A6', hairline: '#FFFFFF24', hairlineStrong: '#FFFFFF30', tile: '#CFCCC2', shadow: '#000000' },
    stage: { wall: '#F5BD1F', floor: '#DDA511', ink: '#1C1E22', detail: '#1C1E22', pattern: 'şerit', line: '#1C1E22', width: .022, sag: .15, hanger: '#1C1E22', plinth: '#F3F1EA' },
  },
  Klasik: {
    dark: false, note: 'Lacivert, bordo, gömleklik çizgi',
    type: { display: 'LibreCaslonText_400Regular', size: .9, tracking: -.8, leading: 1.3, round: .5 },
    colors: { ...base, bg: '#F1F4F7', ink: '#17233A', muted: '#545F73', line: '#D7DEE7', coral: '#7C2438', pale: '#E2E8EF', green: '#3C5472', warmPanel: '#E6ECF2', accentPanel: '#E9E4E9', softPanel: '#F6F8FA', panel: '#E8EDF2', cardPanel: '#E8EDF2', navActive: '#E6DDE3', rail: '#A9B5C4', scrim: '#17233A66', tile: '#F1F4F7', shadow: '#17233A' },
    stage: { wall: '#D3DDE8', floor: '#B7C5D4', ink: '#17233A', detail: '#F1F4F7', pattern: 'çizgili', line: '#A9853A', width: .028, sag: 0, hanger: '#6B4326', plinth: '#F4F7FA' },
  },
  Sportif: {
    dark: false, note: 'Kort yeşili, turuncu, hızlı',
    type: { display: 'BarlowCondensed_700Bold_Italic', size: 1.2, tracking: -.6, leading: 1.2, round: .75 },
    colors: { ...base, bg: '#F1F7F5', ink: '#0B2A2C', muted: '#486264', line: '#D3E1DE', coral: '#B3330F', pale: '#DFECE8', green: '#0E655D', warmPanel: '#E3EFEB', accentPanel: '#F4E5DD', softPanel: '#F8FBFA', panel: '#E6F0ED', cardPanel: '#E6F0ED', navActive: '#F6DFD5', rail: '#9DB9B4', scrim: '#0B2A2C66', tile: '#F1F7F5', shadow: '#0B2A2C' },
    stage: { wall: '#7FC0B4', floor: '#D9734B', ink: '#0B2A2C', detail: '#F8FBFA', pattern: 'kort', line: '#F8FBFA', width: .018, sag: .05, hanger: '#0B2A2C', plinth: '#F8FBFA' },
  },
  Romantik: {
    dark: false, note: 'Pudra, gül kurusu, kurdele',
    type: { display: 'Cormorant_600SemiBold_Italic', size: 1.2, tracking: -.6, leading: 1.2, round: 1.35 },
    colors: { ...base, bg: '#FCF4F3', ink: '#45202D', muted: '#7A5560', line: '#F0DCDC', coral: '#A93256', pale: '#F6E4E4', green: '#85495F', warmPanel: '#F8E7E6', accentPanel: '#F8E0E3', softPanel: '#FFFAF9', panel: '#F8E9E8', cardPanel: '#F8E9E8', navActive: '#F5D7DE', rail: '#D8B2B8', scrim: '#45202D66', tile: '#FCF4F3', shadow: '#45202D' },
    stage: { wall: '#F0D2D2', floor: '#E2B9BC', ink: '#45202D', detail: '#E6C0C2', pattern: 'perde', line: '#A93256', width: .03, sag: .2, hanger: '#B98A5E', plinth: '#FDF1F0' },
  },
};
export const themeFor = (design?: Style): Theme => (design && THEMES[design]) || KOMBIQO;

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
export function applyTheme(design?: Style): Theme {
  const next = themeFor(design);
  if (next !== current) {
    current = next;
    Object.assign(C, next.colors); Object.assign(T, next.type); Object.assign(STAGE, next.stage);
    refresh.forEach(run => run());
  }
  return next;
}
