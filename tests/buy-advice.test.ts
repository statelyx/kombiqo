import { describe, expect, it } from 'vitest';
import { Advice, adviseOn, candidateOf, cutIn, isComplete, likeness, Thought, verdict } from '../src/buy-advice';
import { AppData, DEMO_ITEMS, emptyData, Garment } from '../src/domain';
import { readProduct } from '../src/product-link';
import { HIS } from './fixtures/wardrobes';

const wardrobe = (items: Garment[]): AppData => ({ ...emptyData(), items, profile: { name: '', gender: 'Erkek', brands: [], collections: ['Erkek'] } });
const knit: Thought = { category: 'Üstler', subtype: 'Triko', colorName: 'Bordo' }, tee: Thought = { category: 'Üstler', subtype: 'Tişört', colorName: 'Beyaz' };
const say = (advice: Advice) => { const { title, text } = verdict(advice); return `${title} ${text}`; };
const own = (thought: Thought, more: Partial<Garment> = {}): Garment => ({ ...candidateOf(thought), id: 'own', ...more });

describe('asking before buying', () => {
  it('waits until it knows what the product is', () => {
    expect(isComplete({ category: 'Üstler', colorName: 'Siyah' })).toBe(false);
    expect(isComplete({ category: 'Üstler', subtype: 'Triko' })).toBe(false);
    expect(isComplete({ category: 'Elbiseler', colorName: 'Siyah' })).toBe(true);
  });
  it('puts the piece they already own before the number of outfits', async () => {
    const advice = await adviseOn(wardrobe(HIS), tee);
    expect(advice.alike.some(entry => entry.twin)).toBe(true);
    expect(verdict(advice).title).toContain('çok benzer');
  });
  it('tells apart what differs, and says nothing about pieces it cannot compare', () => {
    const black = candidateOf({ ...knit, colorName: 'Siyah' });
    expect(likeness(black, own({ ...knit, colorName: 'Siyah' }))).toMatchObject({ twin: true });
    expect(likeness(black, own({ ...knit, colorName: 'Siyah' }, { fit: 'Bol' }), 'Dar')).toMatchObject({ twin: false, note: 'Aynı renk, kesimi farklı' });
    expect(likeness(black, own({ ...knit, colorName: 'Lacivert' }))?.note).toContain('yakın renk');
    expect(likeness(black, own({ ...knit, colorName: 'Ekru' }))).toBeUndefined();
    expect(likeness({ ...black, name: 'Yünlü triko' }, own({ ...knit, colorName: 'Siyah' }))?.note).toBe('Aynı renk, kumaşı farklı olabilir');
    expect(likeness(candidateOf(tee), own({ ...tee, name: 'Yeni parça', subtype: undefined }))).toBeUndefined();
  });
  it('never claims there is nothing like it when a piece could not be compared', async () => {
    const vague = own(tee, { name: 'Yeni parça', subtype: undefined });
    expect(say(await adviseOn(wardrobe([...HIS.filter(item => item.category !== 'Üstler'), vague]), knit))).not.toContain('benzeri de yok');
  });
  it('counts only their own pieces, and says so when it had to use the samples', async () => {
    const mixed = await adviseOn(wardrobe([...DEMO_ITEMS, HIS[0]]), knit);
    expect(mixed.sample).toBe(false);
    expect(mixed.ideas).toHaveLength(0);
    const samples = await adviseOn(wardrobe(DEMO_ITEMS), knit);
    expect(samples.sample).toBe(true);
    expect(say(samples)).toContain('Örnek dolapla');
  });
  it('blames the wardrobe, not the product, when nothing can be worn with it yet', async () => {
    const advice = await adviseOn(wardrobe(HIS.filter(item => item.category === 'Üstler')), knit);
    expect(advice.lacks).toEqual(['alt', 'ayakkabı']);
    expect(verdict(advice).title).toBe('Bunu söylemek için erken');
  });
  it('counts a piece that is in the wash', async () => {
    const all = await adviseOn(wardrobe(HIS), knit), washed = await adviseOn(wardrobe(HIS.map(item => ({ ...item, laundry: true }))), knit);
    expect(washed.ideas.length).toBe(all.ideas.length);
  });
  it('judges summer things in summer, whatever the month', async () => {
    const advice = await adviseOn(wardrobe(HIS), { category: 'Ayakkabılar', subtype: 'Sandalet', colorName: 'Siyah' });
    expect(advice.ideas.length).toBeGreaterThan(0);
    expect(advice.ideas.some(idea => idea.season === 'Soğuk günler')).toBe(false);
  });
  it('shows different outfits that all hold the product, the best first', async () => {
    const { ideas } = await adviseOn(wardrobe(HIS), { category: 'Ayakkabılar', subtype: 'Loafer', colorName: 'Bordo' }), first = ideas.findIndex(idea => !idea.best);
    expect(ideas.every(idea => idea.outfit.itemIds.includes('almadan-once'))).toBe(true);
    expect(ideas.slice(first).some(idea => idea.best)).toBe(false);
    const clothes = ideas.map(idea => idea.outfit.itemIds.filter(id => !['Dış giyim', 'Çantalar'].includes(HIS.find(item => item.id === id)?.category ?? '')).sort().join());
    expect(new Set(clothes).size).toBe(ideas.length);
  });
  it('does not praise a colour that never comes back in the wardrobe', async () => {
    const advice = await adviseOn(wardrobe(HIS.filter(item => item.colorName !== 'Turuncu')), { category: 'Çantalar', colorName: 'Turuncu' });
    expect(advice.ideas).toHaveLength(0);
  });
  it('stops when the person leaves', async () => {
    await expect(adviseOn(wardrobe(HIS), knit, async () => { throw new Error('left'); })).rejects.toThrow('left');
  });
  it('goes from a shop page to an answer', async () => {
    const product = readProduct({ url: 'https://www.example.com/siyah-oversize-triko-kazak-p-1', title: '', refused: false, meta: {}, pictures: [], data: [JSON.stringify({ '@type': 'Product', name: 'Oversize Triko Kazak', color: 'Bordo', image: 'https://cdn.example.com/1.jpg' })] })!;
    expect(cutIn(product.name)).toBe('Bol');
    const thought: Thought = { ...product, fit: cutIn(product.name), image: undefined };
    expect(isComplete(thought)).toBe(true);
    expect((await adviseOn(wardrobe(HIS), thought)).ideas.length).toBeGreaterThan(3);
  });
  it('reads the cut only when the name tells it', () => {
    expect(cutIn('Slim Fit Gömlek')).toBe('Dar'); expect(cutIn('Wide Leg Jean')).toBe('Bol'); expect(cutIn('Pamuklu Gömlek')).toBeUndefined();
  });
});
