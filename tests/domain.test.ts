import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { DEFAULT_PREFERENCES, DEMO_ITEMS, emptyData, outfitId, recommend, refreshSamples, removeItem, saveItem, Garment } from '../src/domain';
const run = (items = DEMO_ITEMS) => recommend(items, DEFAULT_PREFERENCES, 'Günlük', [], [], [], [], { date: new Date('2026-04-10T12:00:00') });

describe('Kombiqo recommendations', () => {
  it('never invents products and produces unique complete outfits', () => {
    const outfits = run();
    expect(outfits.length).toBeGreaterThan(3);
    expect(new Set(outfits.map(outfit => outfit.id)).size).toBe(outfits.length);
    for (const outfit of outfits) {
      const parts = outfit.itemIds.map(id => DEMO_ITEMS.find(item => item.id === id));
      expect(parts.every(Boolean)).toBe(true);
      const count = (category: string) => parts.filter(item => item!.category === category).length;
      expect([count('Altlar'), count('Ayakkabılar')]).toEqual([1, 1]);
      // A second top is a layer: a shirt under a knit or a tee under an open shirt.
      expect([1, 2]).toContain(count('Üstler'));
      expect(count('Dış giyim')).toBeLessThanOrEqual(1);
      expect(new Set(outfit.itemIds).size).toBe(parts.length);
    }
  });
  it('does not fabricate outfits for an empty or incomplete wardrobe', () => {
    expect(run([])).toEqual([]);
    expect(run(DEMO_ITEMS.filter(item => item.category !== 'Ayakkabılar'))).toEqual([]);
    expect(run(DEMO_ITEMS.filter(item => item.category === 'Üstler'))).toEqual([]);
  });
  it('uses only products marked for the requested occasion', () => {
    const outfits = recommend(DEMO_ITEMS, DEFAULT_PREFERENCES, 'İş', [], []);
    expect(outfits.length).toBeGreaterThan(0);
    for (const outfit of outfits) expect(outfit.itemIds.every(id => DEMO_ITEMS.find(item => item.id === id)!.occasions.includes('İş'))).toBe(true);
  });
  it('supports a dress and shoes without requiring trousers', () => {
    const dress: Garment = { ...DEMO_ITEMS[0], id: 'dress', category: 'Elbiseler' };
    const outfits = run([dress, DEMO_ITEMS[6]]);
    expect(outfits).toHaveLength(1);
    expect(outfits[0].itemIds).toEqual(['dress', DEMO_ITEMS[6].id]);
  });
  it('respects rejected combinations and preserves deterministic identity', () => {
    const first = run()[0];
    const later = recommend(DEMO_ITEMS, DEFAULT_PREFERENCES, 'Günlük', [], [first.id]);
    expect(later.some(outfit => outfit.id === first.id)).toBe(false);
    expect(outfitId(['b', 'a'], 'Günlük')).toBe(outfitId(['a', 'b'], 'Günlük'));
    expect(outfitId(['a', 'b'], 'İş')).not.toBe(outfitId(['a', 'b'], 'Günlük'));
  });
  it('changes its first suggestion with different style preferences', () => {
    const street = recommend(DEMO_ITEMS, { styles: ['Sokak stili'], fits: ['Bol'], exploration: false }, 'Günlük', [], [], [], [], { date: new Date('2026-04-10T12:00:00') });
    const classic = recommend(DEMO_ITEMS, { styles: ['Klasik'], fits: ['Düz'], exploration: false }, 'Günlük', [], [], [], [], { date: new Date('2026-04-10T12:00:00') });
    expect(street[0].id).not.toBe(classic[0].id);
  });
  it('cleans saved outfits when a referenced garment is removed', () => {
    const outfit = run()[0];
    const data = { ...emptyData(), items: DEMO_ITEMS, saved: [outfit] };
    const result = removeItem(data, outfit.itemIds[0]);
    expect(result.saved).toEqual([]);
    expect(result.items.some(item => item.id === outfit.itemIds[0])).toBe(false);
    expect(data.items).toHaveLength(DEMO_ITEMS.length);
  });
});

describe('editing a garment', () => {
  const outfit = { id: 'o', itemIds: ['demo-1', 'demo-4', 'demo-7'], occasion: 'Günlük' as const, title: '', reason: '' };
  const data = { ...emptyData(), items: [...DEMO_ITEMS], saved: [outfit], rejected: ['x'], trips: [{ id: 't', name: 'Gezi', outfits: [outfit] }] };
  it('keeps saved outfits, trips and hidden ideas when details change', () => {
    const next = saveItem(data, { ...DEMO_ITEMS[0], laundry: true });
    expect(next.items[0].laundry).toBe(true);
    expect(next).toMatchObject({ saved: data.saved, trips: data.trips, rejected: data.rejected });
  });
  it('drops outfits that a new category would break', () => {
    const next = saveItem(data, { ...DEMO_ITEMS[0], category: 'Altlar' });
    expect(next.items).toHaveLength(DEMO_ITEMS.length);
    expect(next.saved).toEqual([]);
    expect(next.trips![0].outfits).toEqual([]);
  });
  it('appends a new garment', () => {
    expect(saveItem(data, { ...DEMO_ITEMS[0], id: 'new' }).items.at(-1)!.id).toBe('new');
  });
});

describe('sample wardrobe', () => {
  it('has a bundled picture for every piece and enough to make outfits', () => {
    expect(new Set(DEMO_ITEMS.map(item => item.id)).size).toBe(DEMO_ITEMS.length);
    for (const item of DEMO_ITEMS) expect(existsSync(`assets/garments/${item.art}.png`)).toBe(true);
    expect(run().length).toBeGreaterThan(3);
  });
  it('replaces samples from before they had pictures and keeps everything the person added', () => {
    const old = (id: string): Garment => ({ ...DEMO_ITEMS[0], id, name: 'Eski örnek', art: undefined, laundry: true });
    const mine: Garment = { ...DEMO_ITEMS[0], id: 'mine', name: 'Benim', demo: undefined, art: undefined, image: 'kombiqo-photo:a.png' };
    const next = refreshSamples({ ...emptyData(), items: [old('demo-1'), old('demo-6'), mine] });
    expect(next.items[0]).toEqual({ ...DEMO_ITEMS[0], laundry: true });
    expect(next.items[1]).toEqual(mine);
    expect(next.items).toHaveLength(DEMO_ITEMS.length + 1);
    // Samples the person deleted later stay deleted.
    const fewer = { ...emptyData(), items: [DEMO_ITEMS[0]] };
    expect(refreshSamples(fewer)).toBe(fewer);
    // An untouched first sample wardrobe gets the newer samples once.
    const first = { ...emptyData(), items: DEMO_ITEMS.slice(0, 14) }, grown = refreshSamples(first);
    expect(grown.items).toHaveLength(DEMO_ITEMS.length);
    expect(refreshSamples(grown)).toBe(grown);
    // Also with own pieces in it and a few samples gone; what is deleted afterwards is not brought back.
    const used = refreshSamples({ ...emptyData(), items: [mine, ...DEMO_ITEMS.slice(2, 12)] });
    expect(used.items).toHaveLength(21);
    const cleared = { ...used, items: used.items.slice(0, 11) };
    expect(refreshSamples(cleared)).toBe(cleared);
  });
});
