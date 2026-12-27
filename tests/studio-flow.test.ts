import { beforeEach, expect, it, vi } from 'vitest';
const pressGarment = vi.fn(), removeBackground = vi.fn(), productPicture = vi.fn(), coverLogos = vi.fn(), localEvidence = vi.fn(), ironPicture = vi.fn();
vi.mock('../src/cutout', () => ({ pressAvailable: true, coverLogos: (...a: unknown[]) => coverLogos(...a), ironPicture: (...a: unknown[]) => ironPicture(...a), productPicture: (...a: unknown[]) => productPicture(...a), pressGarment: (...a: unknown[]) => pressGarment(...a), removeBackground: (...a: unknown[]) => removeBackground(...a) }));
vi.mock('../src/local-analysis', () => ({ localEvidence: (...a: unknown[]) => localEvidence(...a) }));
import { DEMO_ITEMS } from '../src/domain';
import { displayed, ironed, ironedHere, onShelf, pressPiece, shownAs, studioDay, studioPicture, stuck, waiting } from '../src/studio';
import { PressError } from '../src/press-domain';

const piece = { category: 'Altlar' as const, subtype: 'Jean', colorName: 'Mavi', worn: true };
const jeans = { kinds: [{ kind: 'jean', confidence: .9 }] }, bag = { kinds: [{ kind: 'canta', confidence: .9 }] };
const drawn = (image: string, strays = 0) => ({ image, strays });
beforeEach(() => { vi.resetAllMocks(); coverLogos.mockResolvedValue(undefined); });

it('keeps the exact picture when it is good', async () => {
  pressGarment.mockResolvedValue(drawn('exact')); localEvidence.mockResolvedValue(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'exact', similar: false });
  expect(pressGarment).toHaveBeenCalledTimes(1);
});
it('gives the very item a second chance before a lookalike', async () => {
  pressGarment.mockRejectedValueOnce(new Error('Askı yok.')).mockResolvedValueOnce(drawn('exact')); localEvidence.mockResolvedValue(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'exact', similar: false });
  expect(pressGarment).toHaveBeenLastCalledWith('cut', 'Altlar', true);
});
it('falls back to a lookalike of the same kind and colour, and says so', async () => {
  pressGarment.mockResolvedValueOnce(drawn('bad')).mockResolvedValueOnce(drawn('bad')).mockResolvedValueOnce(drawn('alike')); localEvidence.mockResolvedValueOnce(bag).mockResolvedValueOnce(bag).mockResolvedValueOnce(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'alike', similar: true });
  expect(pressGarment).toHaveBeenLastCalledWith('cut', 'Altlar', true, { subtype: 'Jean', colorName: 'Mavi' });
  pressGarment.mockReset().mockRejectedValueOnce(new PressError('logo', true)).mockResolvedValueOnce(drawn('alike')); localEvidence.mockResolvedValue(jeans);
  expect((await pressPiece('cut', piece)).similar).toBe(true);
});
it('spends nothing more when the quota is gone, and never returns a weak picture', async () => {
  pressGarment.mockRejectedValue(new PressError('Bugünkü hak doldu.'));
  await expect(pressPiece('cut', piece)).rejects.toThrow('Bugünkü');
  expect(pressGarment).toHaveBeenCalledTimes(1);
  pressGarment.mockReset().mockResolvedValue(drawn('bad')); localEvidence.mockResolvedValue(bag);
  await expect(pressPiece('cut', piece)).rejects.toThrow('yeterince iyi');
});
it('shows only drawings and studio pictures on the line', () => {
  expect([onShelf({}), onShelf({ image: 'x' }), onShelf({ image: 'x', studio: true })]).toEqual([true, false, true]);
});
it('keeps the place of a piece whose picture is not made yet, but never shows its raw photo', () => {
  const cut = { ...DEMO_ITEMS[0], image: 'x', cutout: true };
  expect(shownAs(cut)).toMatchObject({ id: cut.id, color: cut.color, image: undefined, art: undefined, waits: 'görseli sırada' });
  expect([shownAs(cut, false).waits, shownAs({ ...cut, studioTries: 2 }).waits]).toEqual(['iznini bekliyor', 'net görsel ister']);
  const done = { ...cut, studio: true }; expect(displayed(done)).toBe(done);
});
it('keeps the closest of two pictures when the first strays from the garment', async () => {
  localEvidence.mockResolvedValue(jeans);
  pressGarment.mockResolvedValueOnce(drawn('back', .17)).mockResolvedValueOnce(drawn('same', .05));
  expect(await pressPiece('cut', piece)).toEqual({ image: 'same', similar: false });
  pressGarment.mockReset().mockResolvedValueOnce(drawn('near', .1)).mockResolvedValueOnce(drawn('far', .2));
  expect((await pressPiece('cut', piece)).image).toBe('near');
  pressGarment.mockReset().mockResolvedValueOnce(drawn('near', .1)).mockRejectedValueOnce(new PressError('Hak doldu.'));
  expect((await pressPiece('cut', piece)).image).toBe('near');
});
it('draws the same garment without its logo when the logo is refused', async () => {
  localEvidence.mockResolvedValue(jeans); coverLogos.mockResolvedValue('plain');
  pressGarment.mockRejectedValueOnce(new PressError('logo', true)).mockResolvedValueOnce(drawn('same', .04));
  expect(await pressPiece('cut', piece)).toEqual({ image: 'same', similar: true });
  expect(pressGarment).toHaveBeenLastCalledWith('plain', 'Altlar', true);
});
it('irons only when the piece stays the same, and never takes a lookalike or covers a logo', async () => {
  removeBackground.mockResolvedValue('cut'); localEvidence.mockResolvedValue(jeans);
  pressGarment.mockResolvedValue(drawn('flat', .01));
  expect(await ironed('photo', { ...piece, worn: false })).toBe('flat');
  expect(pressGarment.mock.calls).toEqual([['cut', 'Altlar', false, undefined, true]]);
  pressGarment.mockReset().mockResolvedValue(drawn('other', .13));
  await expect(ironed('photo', piece)).rejects.toThrow('aynı kalacak'); expect(pressGarment).toHaveBeenCalledTimes(2);
  pressGarment.mockReset().mockRejectedValue(new PressError('logo', true));
  await expect(ironed('photo', piece)).rejects.toThrow('aynı kalacak'); expect(coverLogos).not.toHaveBeenCalled();
  pressGarment.mockReset().mockRejectedValue(new PressError('Hak doldu.'));
  await expect(ironed('photo', piece)).rejects.toThrow('Hak doldu');
});
it('irons on the phone when nobody wears the piece', async () => {
  ironPicture.mockResolvedValue('same');
  expect(await ironedHere('photo', { ...piece, worn: false })).toBe('same'); expect(pressGarment).not.toHaveBeenCalled();
  expect(await ironedHere('photo', piece)).toBeUndefined(); expect(ironPicture).toHaveBeenCalledTimes(1);
  ironPicture.mockRejectedValue(new Error('x')); expect(await ironedHere('photo', { ...piece, worn: false })).toBeUndefined();
});
it('prefers the real photo of a shop to a lookalike', async () => {
  localEvidence.mockResolvedValue(jeans); pressGarment.mockResolvedValue(drawn('other', .6)); productPicture.mockResolvedValue('real');
  expect(await pressPiece('cut', { ...piece, worn: false, photo: 'photo' })).toEqual({ image: 'real', similar: false });
  expect(productPicture).toHaveBeenCalledWith('photo', 'Altlar', 2);
  expect(pressGarment).toHaveBeenCalledTimes(2);
});
it('uses the picture of the shop as it is, and draws only when there is none', async () => {
  const shoe = { ...DEMO_ITEMS[0], art: undefined, image: 'cut', originalImage: 'photo', cutout: true };
  productPicture.mockResolvedValue('shop');
  expect(await studioPicture(shoe)).toEqual({ image: 'shop', similar: false });
  expect(pressGarment).not.toHaveBeenCalled();
  productPicture.mockResolvedValue(undefined); pressGarment.mockResolvedValue(drawn('drawn')); localEvidence.mockResolvedValue({ kinds: [{ kind: 'tisort', confidence: .9 }] });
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
