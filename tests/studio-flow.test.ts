import { beforeEach, expect, it, vi } from 'vitest';
const pressGarment = vi.fn(), removeBackground = vi.fn(), localEvidence = vi.fn();
vi.mock('../src/cutout', () => ({ pressGarment: (...a: unknown[]) => pressGarment(...a), removeBackground: (...a: unknown[]) => removeBackground(...a) }));
vi.mock('../src/local-analysis', () => ({ localEvidence: (...a: unknown[]) => localEvidence(...a) }));
import { onShelf, pressPiece } from '../src/studio';
import { PressError } from '../src/press-domain';

const piece = { category: 'Altlar' as const, subtype: 'Jean', colorName: 'Mavi', worn: true };
const jeans = { kinds: [{ kind: 'jean', confidence: .9 }] }, bag = { kinds: [{ kind: 'canta', confidence: .9 }] };
beforeEach(() => { vi.resetAllMocks(); });

it('keeps the exact picture when it is good', async () => {
  pressGarment.mockResolvedValue('exact'); localEvidence.mockResolvedValue(jeans);
  expect(await pressPiece('cut', piece)).toEqual({ image: 'exact', similar: false });
  expect(pressGarment).toHaveBeenCalledTimes(1);
});
it('falls back to a lookalike of the same kind and colour, and says so', async () => {
  pressGarment.mockResolvedValueOnce('bad').mockResolvedValueOnce('alike'); localEvidence.mockResolvedValueOnce(bag).mockResolvedValueOnce(jeans);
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
