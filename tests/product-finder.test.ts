import { beforeEach, expect, it, vi } from 'vitest';
const productPicture = vi.fn(), localEvidence = vi.fn(), downloadPicture = vi.fn(), removeBackground = vi.fn();
vi.mock('../src/cutout', () => ({ productPicture: (...a: unknown[]) => productPicture(...a), removeBackground: (...a: unknown[]) => removeBackground(...a) }));
vi.mock('../src/local-analysis', () => ({ localEvidence: (...a: unknown[]) => localEvidence(...a) }));
vi.mock('../src/link-view', () => ({ downloadPicture: (...a: unknown[]) => downloadPicture(...a) }));
import { bringIn } from '../src/bring-in';
import { findPicture } from '../src/product-finder';
import { onShelf } from '../src/studio';

const worn = { person: true, kinds: [{ kind: 'tisort', confidence: .8 }] }, alone = { kinds: [{ kind: 'tisort', confidence: .9 }] }, shoe = { kinds: [{ kind: 'sneaker', confidence: .9 }] };
const images = [1, 2, 3, 4, 5].map(n => `https://a.test/${n}.jpg`), at = (n: number) => `https://a.test/${n}.jpg`;
const see = (seen: Record<string, object>) => localEvidence.mockImplementation(async (image: string) => seen[image] ?? worn);
beforeEach(() => { vi.resetAllMocks(); downloadPicture.mockImplementation(async (url: string) => url); });

it('passes over the cover and takes the studio shot further down', async () => {
  see({ [at(4)]: alone }); productPicture.mockResolvedValue('clean');
  expect(await findPicture({ images, category: 'Üstler' })).toMatchObject({ image: at(4), finished: 'clean', worn: false });
  expect(productPicture.mock.calls).toEqual([[at(4), 'Üstler', 0]]);
});
it('prefers a slanted photo of the product itself to one that has to be drawn', async () => {
  see({ [at(3)]: alone }); productPicture.mockImplementation(async (_: string, __: string, pose: number) => pose === 1 ? 'upright' : undefined);
  expect(await findPicture({ images, category: 'Üstler' })).toMatchObject({ image: at(3), finished: 'upright', worn: false });
  expect(productPicture.mock.calls.map(call => call[2])).toEqual([0, 1]);
});
it('does not take a picture of another garment', async () => {
  see({ [at(2)]: shoe, [at(5)]: alone }); productPicture.mockResolvedValue('clean');
  expect((await findPicture({ images, category: 'Üstler' })).image).toBe(at(5));
});
it('falls back to the clearest photo when there is no studio shot', async () => {
  see({ [at(1)]: { person: true, kinds: [{ kind: 'pantolon', confidence: .9 }] }, [at(3)]: { person: true, kinds: [{ kind: 'tisort', confidence: .97 }] } });
  const found = await findPicture({ images, category: 'Üstler' });
  expect(found).toMatchObject({ image: at(3), worn: true }); expect(found.finished).toBeUndefined();
});
it('goes on when single pictures cannot be loaded, and gives up only when none can', async () => {
  see({ [at(2)]: alone }); productPicture.mockResolvedValue('clean');
  downloadPicture.mockImplementation(async (url: string) => { if (url === at(1)) throw new Error('403'); return url; });
  expect((await findPicture({ images, category: 'Üstler' })).finished).toBe('clean');
  downloadPicture.mockRejectedValue(new Error('403'));
  await expect(findPicture({ images, category: 'Üstler' })).rejects.toThrow('403');
});
it('makes a full garment that has its place in the row at once', async () => {
  const product = { name: 'Basic tişört', brand: 'Zara', colorName: 'Kırmızı', category: 'Üstler' as const, subtype: 'Tişört', fabric: 'Pamuk' };
  const done = (await bringIn(product, { image: 'photo', finished: 'clean', evidence: alone, worn: false }))!;
  expect(done).toMatchObject({ name: 'Kırmızı basic tişört', brand: 'Zara', colorName: 'Kırmızı', fabric: 'Pamuk', image: 'clean', originalImage: 'photo', studio: true }); expect(onShelf(done)).toBe(true);
  removeBackground.mockResolvedValue('cut');
  const later = (await bringIn(product, { image: 'photo', evidence: worn, worn: true }))!;
  expect(later).toMatchObject({ image: 'cut', cutout: true, worn: true, shop: true }); expect(onShelf(later)).toBe(false);
  expect(await bringIn({}, { image: 'photo', evidence: {}, worn: false })).toBeUndefined();
});
