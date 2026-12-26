import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ Platform: { select: (options: any) => options.ios } }));
import { DEMO_ITEMS, STYLES, emptyData, readStored, tastes } from '../src/domain';
import { COLORS, colorOrder } from '../src/palettes';
import { C, T, applyTheme, themeFor, themed } from '../src/theme';

const channel = (value: number) => value <= .03928 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
const light = (hex: string) => [1, 3, 5].map(i => channel(parseInt(hex.slice(i, i + 2), 16) / 255)).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
const contrast = (a: string, b: string) => { const [high, low] = [light(a), light(b)].sort((x, y) => y - x); return (high + .05) / (low + .05); };

afterEach(() => { applyTheme(); });
describe('style designs', () => {
  it.each([...[undefined, ...STYLES].map(style => ({ style, color: undefined as string | undefined })), ...Object.keys(COLORS).map(color => ({ style: undefined, color }))])('$style $color keeps every text readable', ({ style, color }) => {
    const { colors: c, stage } = themeFor(style, color);
    // Black clothes have to stand out from the wall and from a tile.
    for (const back of [stage.wall, c.tile]) expect(contrast('#151515', back)).toBeGreaterThan(2.4);
    for (const surface of [c.bg, c.panel, c.cardPanel, c.warmPanel, c.accentPanel, c.pale]) for (const text of [c.ink, c.muted, c.coral, c.green]) expect(contrast(text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    for (const filled of [c.ink, c.coral, c.green]) expect(contrast(c.white, filled)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.coral, c.navActive)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.warningText, c.warningBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(stage.ink, stage.wall)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(stage.ink, stage.floor)).toBeGreaterThanOrEqual(4.5);
  });
  it('lets every style wear every colour and falls back when a colour is unknown', () => {
    const night = themeFor('Romantik', 'gece');
    expect(night.dark).toBe(true); expect(night.type).toBe(themeFor('Romantik').type); expect(night.stage.pattern).toBe('perde');
    expect(themeFor('Romantik', 'gece')).toBe(night);
    expect(themeFor('Klasik', 'gece')).toBe(themeFor('Klasik')); expect(themeFor('Klasik').note).toContain('Gece laciverti');
    expect(themeFor('Romantik', 'yok')).toBe(themeFor('Romantik')); expect(themeFor('Klasik').dark).toBe(true);
    for (const women of [true, false]) expect([...colorOrder(women)].sort()).toEqual(Object.keys(COLORS).sort());
    expect(colorOrder(true)[0]).toBe('pudra');
    expect(readStored(JSON.stringify({ ...emptyData(), items: DEMO_ITEMS, color: 'gece' })).data.color).toBe('gece');
  });
  it('rebuilds sheets made earlier, also those made from another sheet', () => {
    const first = themed(() => ({ page: { color: C.ink, radius: T.r(20) } })), second = themed(() => ({ ...first, extra: C.bg }));
    applyTheme('Sokak stili');
    expect(first.page).toEqual({ color: themeFor('Sokak stili').colors.ink, radius: 14 });
    expect(second.page).toBe(first.page); expect(second.extra).toBe(C.bg);
    applyTheme();
    expect(first.page).toEqual({ color: '#282F29', radius: 20 });
  });
  it('stores the answer, counts it as a taste and rejects unknown designs', () => {
    const data = { ...emptyData(), items: DEMO_ITEMS, design: 'Romantik' as const };
    expect(readStored(JSON.stringify(data)).data.design).toBe('Romantik');
    expect(tastes(data).styles).toEqual(['Romantik', 'Minimal', 'Sokak stili']);
    expect(data.preferences.styles).toEqual(['Minimal', 'Sokak stili']);
    expect(() => readStored(JSON.stringify({ ...data, design: 'Uzay' }))).toThrow();
  });
});
