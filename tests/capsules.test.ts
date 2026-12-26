import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { addLook, garmentOf, LOOKS, looksFor, missingPieces, outfitOf, PIECES, SEASONS, seasonOf, WARDROBES, wardrobeOf } from '../src/capsules';
import { COLORS, emptyData, Garment, readStored } from '../src/domain';
import { traits } from '../src/stylist';
import { SUBTYPES } from '../src/wardrobe-tools';

describe('season capsules', () => {
  const count = (parts: Garment[], category: string) => parts.filter(part => part.category === category).length;
  it('offers at least four complete looks for every season and wardrobe', () => {
    for (const wardrobe of WARDROBES) for (const season of SEASONS) {
      const looks = looksFor(wardrobe, season, () => true);
      expect(looks.length, `${wardrobe} ${season}`).toBeGreaterThanOrEqual(4);
      for (const look of looks) {
        const parts = look.pieces.map(garmentOf);
        expect(count(parts, 'Ayakkabılar'), look.id).toBe(1);
        expect(count(parts, 'Elbiseler') + count(parts, 'Altlar'), look.id).toBe(1);
        for (const part of parts) {
          expect(part.occasions, `${look.id} ${part.art}`).toContain(look.occasion);
          expect(part.seasons, `${look.id} ${part.art}`).toContain(season);
          expect(['Unisex', wardrobe], `${look.id} ${part.art}`).toContain(part.collection);
        }
      }
    }
    expect(new Set(LOOKS.map(look => look.id)).size).toBe(LOOKS.length);
  });
  // The owner turned down looks of three plain pieces: a jumper, trousers and shoes are not a styled outfit.
  it('layers every look, mixes fabrics and tells how to wear it', () => {
    for (const look of LOOKS) {
      const parts = look.pieces.map(garmentOf), all = parts.map(traits);
      expect(parts.length, look.id).toBeGreaterThanOrEqual(4);
      expect(count(parts, 'Dış giyim') + count(parts, 'Üstler') + count(parts, 'Çantalar'), look.id).toBeGreaterThanOrEqual(2);
      expect(new Set(all.map(part => part.fabric)).size, look.id).toBeGreaterThanOrEqual(2);
      expect(look.note.length, look.id).toBeGreaterThan(60);
      expect(all.filter(part => !['Siyah', 'Beyaz', 'Ekru', 'Gri', 'Lacivert', 'Kahve'].includes(part.colour) && part.fabric !== 'denim').map(part => part.colour).filter((colour, at, list) => list.indexOf(colour) === at).length, look.id).toBeLessThanOrEqual(3);
    }
    const bodies = LOOKS.map(look => `${look.wardrobe} ${look.pieces.slice(0, -1).sort().join()}`);
    expect(new Set(bodies).size).toBe(bodies.length);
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
    const all = looksFor('Erkek', 'Kış', () => true), some = looksFor('Erkek', 'Kış', art => art !== 'chelsea-siyah');
    expect(some).toEqual(all.filter(look => !look.pieces.includes('chelsea-siyah')));
    expect(some.length).toBeLessThan(all.length);
  });
  it('bundles a file for every listed picture', () => {
    for (const [, name] of readFileSync('src/starters.ts', 'utf8').matchAll(/garments\/([\w-]+)\.png/g)) expect(existsSync(`assets/garments/${name}.png`), name).toBe(true);
  });
  it('adds only missing pieces, keeps edits and stores safely', () => {
    const [first, second] = LOOKS.filter(look => look.pieces.includes('blazer-gri') && look.wardrobe === 'Erkek');
    const once = addLook(emptyData(), first);
    const edited = { ...once, items: once.items.map(item => ({ ...item, name: `Benim ${item.name}` })) };
    const twice = addLook(edited, second);
    expect(missingPieces(twice, second)).toHaveLength(0);
    expect(twice.items.filter(item => item.art === 'blazer-gri')).toEqual([expect.objectContaining({ name: 'Benim Gri blazer' })]);
    expect(addLook(twice, first).items).toHaveLength(twice.items.length);
    expect(outfitOf(first).itemIds.every(id => twice.items.some(item => item.id === id))).toBe(true);
    expect(readStored(JSON.stringify(twice)).data.items).toHaveLength(twice.items.length);
  });
  it('opens on the current season and the wardrobe from the profile', () => {
    expect([0, 3, 6, 9, 11].map(month => seasonOf(new Date(2026, month, 15)))).toEqual(['Kış', 'İlkbahar', 'Yaz', 'Sonbahar', 'Kış']);
    expect(wardrobeOf({ ...emptyData(), profile: { name: '', gender: '', brands: [], collections: ['Kadın'] } })).toBe('Kadın');
  });
});
