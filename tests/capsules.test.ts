import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { addLook, garmentOf, LOOKS, looksFor, missingPieces, outfitOf, PIECES, SEASONS, seasonOf, WARDROBES, wardrobeOf } from '../src/capsules';
import { COLORS, emptyData, readStored } from '../src/domain';
import { SUBTYPES } from '../src/wardrobe-tools';

describe('season capsules', () => {
  it('offers three complete looks for every season and wardrobe', () => {
    for (const wardrobe of WARDROBES) for (const season of SEASONS) {
      const looks = looksFor(wardrobe, season, () => true);
      expect(looks).not.toHaveLength(0);
      for (const look of looks) {
        const parts = look.pieces.map(garmentOf), has = (category: string) => parts.filter(part => part.category === category).length;
        expect(has('Ayakkabılar'), look.id).toBe(1);
        expect(has('Elbiseler') || (has('Üstler') === 1 && has('Altlar') === 1 ? 1 : 0), look.id).toBe(1);
        for (const part of parts) {
          expect(part.occasions, `${look.id} ${part.art}`).toContain(look.occasion);
          expect(part.seasons, `${look.id} ${part.art}`).toContain(season);
          expect(['Unisex', wardrobe], `${look.id} ${part.art}`).toContain(part.collection);
        }
      }
    }
    expect(new Set(LOOKS.map(look => look.id)).size).toBe(LOOKS.length);
  });
  it('describes every piece with words the app knows, and uses every piece', () => {
    const used = new Set(LOOKS.flatMap(look => look.pieces));
    for (const [art, piece] of Object.entries(PIECES)) {
      expect(used, art).toContain(art);
      expect(SUBTYPES[piece.category], art).toContain(piece.subtype);
      expect(COLORS.map(color => color.name), art).toContain(piece.colorName);
    }
  });
  it('hides a look while one of its pictures is missing', () => {
    expect(looksFor('Erkek', 'Kış', art => art !== 'chelsea-siyah')).toHaveLength(2);
  });
  it('bundles a file for every listed picture', () => {
    for (const [, name] of readFileSync('src/starters.ts', 'utf8').matchAll(/garments\/([\w-]+)\.png/g)) expect(existsSync(`assets/garments/${name}.png`), name).toBe(true);
  });
  it('adds only missing pieces, keeps edits and stores safely', () => {
    const [first, second] = LOOKS.filter(look => look.pieces.includes('palto-antrasit') && look.wardrobe === 'Erkek');
    const once = addLook(emptyData(), first);
    const edited = { ...once, items: once.items.map(item => ({ ...item, name: `Benim ${item.name}` })) };
    const twice = addLook(edited, second);
    expect(missingPieces(twice, second)).toHaveLength(0);
    expect(twice.items.filter(item => item.art === 'palto-antrasit')).toEqual([expect.objectContaining({ name: 'Benim Antrasit yün palto' })]);
    expect(addLook(twice, first).items).toHaveLength(twice.items.length);
    expect(outfitOf(first).itemIds.every(id => twice.items.some(item => item.id === id))).toBe(true);
    expect(readStored(JSON.stringify(twice)).data.items).toHaveLength(twice.items.length);
  });
  it('opens on the current season and the wardrobe from the profile', () => {
    expect([0, 3, 6, 9, 11].map(month => seasonOf(new Date(2026, month, 15)))).toEqual(['Kış', 'İlkbahar', 'Yaz', 'Sonbahar', 'Kış']);
    expect(wardrobeOf({ ...emptyData(), profile: { name: '', gender: '', brands: [], collections: ['Kadın'] } })).toBe('Kadın');
  });
});
