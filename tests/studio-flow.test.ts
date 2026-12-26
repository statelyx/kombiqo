import { beforeEach, expect, it, vi } from 'vitest';
const pressGarment = vi.fn(), removeBackground = vi.fn(), productPicture = vi.fn(), localEvidence = vi.fn();
vi.mock('../src/cutout', () => ({ productPicture: (...a: unknown[]) => productPicture(...a), pressGarment: (...a: unknown[]) => pressGarment(...a), removeBackground: (...a: unknown[]) => removeBackground(...a) }));
vi.mock('../src/local-analysis', () => ({ localEvidence: (...a: unknown[]) => localEvidence(...a) }));
import { DEMO_ITEMS } from '../src/domain';
import { inRow, onShelf, pressPiece, rowNote, studioDay, studioPicture, stuck, waiting } from '../src/studio';
import { PressError } from '../src/press-domain';

const piece = { category: 'Altlar' as const, subtype: 'Jean', colorName: 'Mavi', worn: true };
const jeans = { kinds: [{ kind: 'jean', confidence: .9 }] }, bag = { kinds: [{ kind: 'canta', confidence: .9 }] };
beforeEach(() => { vi.resetAllMocks(); });

it('keeps the exact picture when it is good', async () => {
  pressGarment.mockResolvedValue('exact'); localEvidence.mockResolvedValue(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'exact', similar: false });
  expect(pressGarment).toHaveBeenCalledTimes(1);
});
it('gives the very item a second chance before a lookalike', async () => {
  pressGarment.mockRejectedValueOnce(new Error('Askı yok.')).mockResolvedValueOnce('exact'); localEvidence.mockResolvedValue(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'exact', similar: false });
  expect(pressGarment).toHaveBeenLastCalledWith('cut', 'Altlar', true);
});
it('falls back to a lookalike of the same kind and colour, and says so', async () => {
  pressGarment.mockResolvedValueOnce('bad').mockResolvedValueOnce('bad').mockResolvedValueOnce('alike'); localEvidence.mockResolvedValueOnce(bag).mockResolvedValueOnce(bag).mockResolvedValueOnce(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'alike', similar: true });
  expect(pressGarment).toHaveBeenLastCalledWith('cut', 'Altlar', true, { subtype: 'Jean', colorName: 'Mavi' });
  pressGarment.mockReset().mockRejectedValueOnce(new PressError('logo', true)).mockResolvedValueOnce('alike'); localEvidence.mockResolvedValue(jeans);
  expect((await pressPiece('cut', piece)).similar).toBe(true);
});
it('spends nothing more when the quota is gone, and never returns a weak picture', async () => {
  pressGarment.mockRejectedValue(new PressError('Bugünkü hak doldu.'));
  await expect(pressPiece('cut', piece)).rejects.toThrow('Bugünkü');
  expect(pressGarment).toHaveBeenCalledTimes(1);
  pressGarment.mockReset().mockResolvedValue('bad'); localEvidence.mockResolvedValue(bag);
  await expect(pressPiece('cut', piece)).rejects.toThrow('yeterince iyi');
});
it('shows only drawings and studio pictures on the line', () => {
  expect([onShelf({}), onShelf({ image: 'x' }), onShelf({ image: 'x', studio: true })]).toEqual([true, false, true]);
});
it('gives a cut-out piece its place in the row at once, and says what it waits for', () => {
  const cut = { ...DEMO_ITEMS[0], image: 'x', cutout: true };
  expect([inRow(cut), inRow({ image: 'x' }), inRow({})]).toEqual([true, false, true]);
  expect([rowNote(cut), rowNote({ ...cut, studioTries: 2 }), rowNote({ ...cut, studio: true })]).toEqual(['Mağaza görünümü bekleniyor', 'Daha net bir görsel ister', undefined]);
});
it('uses the picture of the shop as it is, and draws only when there is none', async () => {
  const shoe = { ...DEMO_ITEMS[0], art: undefined, image: 'cut', originalImage: 'photo', cutout: true };
  productPicture.mockResolvedValue('shop');
  expect(await studioPicture(shoe)).toEqual({ image: 'shop', similar: false });
  expect(pressGarment).not.toHaveBeenCalled();
  productPicture.mockResolvedValue(undefined); pressGarment.mockResolvedValue('drawn'); localEvidence.mockResolvedValue({ kinds: [{ kind: 'tisort', confidence: .9 }] });
  expect((await studioPicture(shoe)).image).toBe('drawn');
  productPicture.mockClear();
  await studioPicture({ ...shoe, worn: true });
  expect(productPicture).not.toHaveBeenCalled();
});
it('prepares waiting pieces once a day, twice at most, then asks for a better photo', () => {
  const base = { ...DEMO_ITEMS[0], image: 'x' }, today = studioDay(new Date('2026-12-25T23:30:00Z'));
  expect(today).toBe('2026-12-25');
  const items = [{ ...base, id: 'new' }, { ...base, id: 'tried', studioTries: 1, studioTried: today }, { ...base, id: 'yesterday', studioTries: 1, studioTried: '2026-12-24' }, { ...base, id: 'stuck', studioTries: 2, studioTried: '2026-12-24' }, { ...base, id: 'done', studio: true }, DEMO_ITEMS[1]];
  expect(waiting(items, today).map(item => item.id)).toEqual(['new', 'yesterday']);
  expect(stuck(items).map(item => item.id)).toEqual(['stuck']);
});
