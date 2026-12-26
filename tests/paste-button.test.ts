import { beforeEach, expect, it, vi } from 'vitest';
const board = vi.hoisted(() => ({ getImageAsync: vi.fn(), getStringAsync: vi.fn(), getUrlAsync: vi.fn(), hasImageAsync: vi.fn() }));
vi.mock('expo-clipboard', () => board);
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('../src/page-ui', () => ({ Big: () => null }));
import { readClipboard } from '../src/paste-button';

beforeEach(() => { board.getImageAsync.mockResolvedValue(null); board.getStringAsync.mockResolvedValue(''); board.getUrlAsync.mockResolvedValue(null); board.hasImageAsync.mockResolvedValue(false); });
it('prefers a copied picture', async () => {
  board.getImageAsync.mockResolvedValue({ data: 'data:image/png;base64,AA' }); board.getStringAsync.mockResolvedValue('https://a.test');
  expect(await readClipboard()).toEqual({ image: 'data:image/png;base64,AA' });
});
it('takes a link that was copied as an address only', async () => {
  board.getUrlAsync.mockResolvedValue('https://a.test/p1');
  expect(await readClipboard()).toEqual({ text: 'https://a.test/p1', unread: false });
});
it('tells a refused picture from an empty clipboard', async () => {
  expect((await readClipboard()).unread).toBe(false);
  board.getImageAsync.mockRejectedValue(new Error('no')); board.hasImageAsync.mockResolvedValue(true);
  expect((await readClipboard()).unread).toBe(true);
});
