import { describe, expect, it } from 'vitest';
import { Coloring, EYES, GOOD, HAIRS, PAIRS, SHADES, SKINS, heard, paletteFor, readingOf, reasons, shadeOf, sideOf, suitOf, suits } from '../src/colouring';
import { COLORS, DEFAULT_PREFERENCES, DEMO_ITEMS, Garment, Profile, createBackup, emptyData, parseBackup, recommend } from '../src/domain';
import { HERS, HIS } from './fixtures/wardrobes';

const told = (eyes: string, picks: number[], more: Partial<Coloring> = {}): Coloring => ({ skin: 'Buğday', hair: 'Koyu kahve', eyes, picks, ...more });
const WARM = told('Kahve', [1, 1, 1]), COOL = told('Mavi', [-1, -1, -1]);
const who = (coloring?: Coloring): Profile => ({ name: '', gender: 'Belirtmek istemiyorum', brands: [], coloring });
const ideas = (items: Garment[], coloring?: Coloring, temperature = 12) => recommend(items, DEFAULT_PREFERENCES, 'Günlük', [], [], [], [], { weather: { temperature }, profile: who(coloring) });

describe('colours that suit the face', () => {
  it('has a shade for every colour name a garment can carry', () => {
    for (const { name, hex } of COLORS) expect(shadeOf({ colorName: name, color: hex })?.family).toBe(name);
    expect(new Set(SHADES.map(shade => shade.name)).size).toBe(SHADES.length);
  });
  it('tells shades of one colour apart', () => {
    expect(shadeOf({ colorName: 'Kırmızı', color: '#8C1F2B' })?.name).toBe('Vişne');
    expect(shadeOf({ colorName: 'Gri', color: '#4B4D52' })?.name).toBe('Antrasit');
    expect(shadeOf({ colorName: 'Kırmızı', color: '' })?.family).toBe('Kırmızı');
    expect(shadeOf({ colorName: 'Bilinmeyen', color: '#000000' })).toBeUndefined();
  });
  it('trusts what the person saw more than eye colour', () => {
    expect(sideOf(readingOf(told('Mavi', [1, 1, 1]))!)).toBe('warm');
    expect(sideOf(readingOf(told('Siyah', [-1, -1, -1]))!)).toBe('cool');
    expect(sideOf(readingOf(told('Mavi', [0, 0, 0]))!)).toBe('cool');
  });
  it('concludes nothing about contrast from covered or shaved heads and dark skin with dark hair', () => {
    for (const hair of ['Örtülü', 'Saçsız']) expect(readingOf(told('Kahve', [], { hair }))!.contrast).toBe(0);
    for (const skin of ['Koyu', 'Çok koyu']) expect(readingOf(told('Kahve', [], { skin, hair: 'Siyah' }))!.contrast).toBe(0);
    expect(readingOf(told('Kahve', [], { skin: 'Açık', hair: 'Siyah' }))!.contrast).toBe(1);
    expect(readingOf(told('Mavi', [], { skin: 'Açık', hair: 'Sarı' }))!.contrast).toBe(-1);
  });
  it('gives everybody several colours, whatever they answer', () => {
    for (const skin of SKINS) for (const hair of HAIRS) for (const eyes of EYES) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) {
      const value = { skin: skin.name, hair: hair.name, eyes: eyes.name, picks: [a, b, c] }, { best, away } = paletteFor(readingOf(value)!);
      expect(best.length, JSON.stringify(value)).toBeGreaterThanOrEqual(5);
      expect(new Set(best.map(shade => shade.family)).size).toBeGreaterThanOrEqual(3);
      expect(best.some(shade => away.includes(shade))).toBe(false);
      expect(reasons(value).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('agrees with the pairs it shows', () => {
    const warm = readingOf(WARM)!, cool = readingOf(COOL)!;
    for (const pair of PAIRS) for (const [cloth, better, worse] of [[pair.warm, warm, cool], [pair.cool, cool, warm]] as const) {
      const shade = SHADES.find(entry => entry.name === cloth.name)!;
      expect(suits(shade, better)).toBeGreaterThan(GOOD);
      expect(suits(shade, worse)).toBeLessThan(0);
    }
  });
  it('looks only at what is worn near the face', () => {
    const reading = readingOf(WARM), trousers = DEMO_ITEMS.find(item => item.art === 'pantolon-kahve')!;
    expect(suitOf(trousers, reading)).toBe(0);
    expect(suitOf(DEMO_ITEMS.find(item => item.art === 'palto-camel')!, reading)).toBeGreaterThan(GOOD);
  });
  it('ignores answers it does not know instead of failing', () => {
    expect(readingOf({ skin: 'Mor', hair: 'Siyah', eyes: 'Mavi', picks: [] })).toBeUndefined();
    expect(readingOf({ skin: 'Açık', hair: 'Siyah', eyes: 'Mavi', picks: 'x' as any })).toBeDefined();
    expect(readingOf({})).toBeUndefined();
    expect(heard(who({ ...WARM, off: true }))).toBeUndefined();
  });
  it('is kept in a backup', () => {
    expect(parseBackup(createBackup({ ...emptyData(), profile: who(WARM) })).profile?.coloring).toEqual(WARM);
  });
});

describe('outfits that listen to it', () => {
  const near = (items: Garment[], coloring: Coloring, by?: Coloring) => ideas(items, by).slice(0, 5).reduce((sum, outfit) => sum + items.filter(item => outfit.itemIds.includes(item.id)).reduce((part, item) => part + suitOf(item, readingOf(coloring)), 0), 0);
  it('brings suiting colours forward in every wardrobe', () => {
    for (const items of [DEMO_ITEMS, HIS, HERS]) for (const coloring of [WARM, COOL]) expect(near(items, coloring, coloring)).toBeGreaterThan(near(items, coloring));
  });
  it('changes nothing when it is off or was never told', () => {
    expect(ideas(DEMO_ITEMS, { ...WARM, off: true })).toEqual(ideas(DEMO_ITEMS));
  });
  it('never brings back plain outfits for the sake of a colour', () => {
    for (const items of [DEMO_ITEMS, HIS, HERS]) for (const coloring of [WARM, COOL]) for (const outfit of ideas(items, coloring).slice(0, 5)) expect(outfit.title).not.toBe('Güvenli seçim');
  });
});
