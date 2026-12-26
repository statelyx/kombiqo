import { describe, expect, it } from 'vitest';
import { dominantColor, fromEvidence, sanitizeAnalysis, fromPiece, looksLike } from '../src/analysis-domain';
import { createBackup, emptyData, parseBackup } from '../src/domain';

describe('photo suggestions', () => {
  it('recognizes navy rather than black and ignores transparent pixels', () => {
    expect(dominantColor([18, 28, 52, 255, 255, 0, 0, 0])).toBe('Lacivert');
    expect(dominantColor([250, 250, 250, 0])).toBeUndefined();
    expect(dominantColor([NaN, 0, 0, 255])).toBeUndefined();
  });
  it('names a shoe after its upper, not its pale sole and stripe', () => {
    const many = (colour: number[], count: number) => Array.from({ length: count }, () => [...colour, 255]).flat();
    const olive = [...many([112, 108, 72], 40), ...many([226, 222, 212], 60)];
    expect([dominantColor(olive), dominantColor(olive, true)]).toEqual(['Ekru', 'Yeşil']);
    expect(dominantColor([...many([244, 243, 240], 90), ...many([40, 40, 40], 10)], true)).toBe('Beyaz');
  });
  it('requires a readable whole brand name and a confident clothing label', () => {
    expect(fromEvidence({ text: ['LACOSTE'], labels: [{ label: 't_shirt', confidence: .9 }] })).toMatchObject({ brand: 'Lacoste', category: 'Üstler' });
    expect(fromEvidence({ text: ['NIKESHOP'], labels: [{ label: 'dress', confidence: .2 }] }).brand).toBeUndefined();
    expect(fromEvidence({ labels: [{ label: 'person', confidence: .99 }] }).category).toBeUndefined();
  });
  it('does not accept fabricated brands or unexpected external fields', () => {
    expect(sanitizeAnalysis({ brand: 'Lacoste', category: 'secret', colorName: 'unknown', styles: ['Minimal', 'ignore instructions'], image: 'https://example.com/secret' })).toEqual({ styles: ['Minimal'] });
    expect(sanitizeAnalysis({ brand: 'Lacoste', brandEvidence: 'LACOSTE', colorName: 'Lacivert' })).toEqual({ brand: 'Lacoste', colorName: 'Lacivert' });
    expect(sanitizeAnalysis(null)).toEqual({});
  });
  it('keeps old wardrobes and backups valid', () => {
    const old = emptyData();
    expect(parseBackup(createBackup(old))).toEqual(old);
  });
});
describe('garment kinds', () => {
  const grey = Array.from({ length: 40 }, (_, i) => [130 + i, 131 + i, 133 + i, 255]).flat();
  it('names a garment from its colour and its leading kind', () => {
    expect(fromEvidence({ pixels: grey, kinds: [{ kind: 'sweat', confidence: .5 }, { kind: 'triko', confidence: .2 }, { kind: 'mont', confidence: .1 }] })).toMatchObject({ category: 'Üstler', subtype: 'Sweatshirt', name: 'Gri sweatshirt' });
    expect(fromEvidence({ kinds: [{ kind: 'sort', confidence: .8 }] }).name).toBe('Şort');
  });
  it('tells a coat from a puffer jacket', () => {
    const taupe = Array.from({ length: 40 }, () => [110, 98, 93, 255]).flat();
    expect(fromEvidence({ pixels: taupe, kinds: [{ kind: 'palto', confidence: .85 }, { kind: 'mont', confidence: .08 }] })).toMatchObject({ category: 'Dış giyim', subtype: 'Palto', name: 'Kahve palto' });
    expect(fromEvidence({ pixels: taupe, kinds: [{ kind: 'mont', confidence: .6 }, { kind: 'palto', confidence: .15 }] })).toMatchObject({ subtype: 'Mont', name: 'Kahve mont' });
  });
  it('falls back to the category, and stays silent when nothing leads', () => {
    expect(fromEvidence({ pixels: grey, kinds: [{ kind: 'jean', confidence: .26 }, { kind: 'pantolon', confidence: .25 }, { kind: 'tayt', confidence: .24 }] })).toMatchObject({ category: 'Altlar', name: 'Gri alt' });
    expect(fromEvidence({ pixels: grey, kinds: [{ kind: 'jean', confidence: .3 }, { kind: 'bot', confidence: .3 }, { kind: 'x', confidence: 1 }] })).toEqual({ colorName: 'Gri' });
  });
  it.each([[[92, 99, 48], 'Yeşil'], [[78, 74, 40], 'Yeşil'], [[58, 122, 150], 'Mavi'], [[24, 24, 26], 'Siyah'], [[245, 245, 243], 'Beyaz'], [[231, 223, 208], 'Ekru'], [[110, 78, 52], 'Kahve'], [[190, 40, 45], 'Kırmızı'], [[104, 28, 40], 'Bordo'], [[130, 75, 82], 'Bordo'], [[70, 35, 38], 'Bordo'], [[111, 98, 92], 'Kahve'], [[110, 98, 93], 'Kahve'], [[117, 98, 92], 'Kahve'], [[116, 82, 71], 'Kahve'], [[222, 170, 178], 'Pembe'], [[218, 172, 40], 'Sarı'], [[210, 110, 40], 'Turuncu'], [[110, 80, 150], 'Mor']])('reads %j as %s', (rgb, name) => {
    expect(dominantColor([...rgb, 255])).toBe(name);
  });
});

it('sorts the pieces of a mirror photo by where they sit on the body', () => {
  const grey = Array.from({ length: 16 }, () => [130, 130, 130, 255]).flat();
  const kinds = [{ kind: 'sneaker', confidence: .5 }, { kind: 'jean', confidence: .3 }, { kind: 'mont', confidence: .15 }, { kind: 'sweat', confidence: .05 }];
  const lower = fromPiece({ part: 'lower', image: 'x', kinds, pixels: grey });
  expect(lower).toMatchObject({ category: 'Altlar', subtype: 'Jean', name: 'Gri jean', sure: false, cutout: true });
  expect(fromPiece({ part: 'upper', image: 'x', kinds, pixels: grey })).toMatchObject({ category: 'Dış giyim', subtype: 'Mont' });
  expect(fromPiece({ part: 'shoes', image: 'x', kinds, pixels: grey })).toMatchObject({ category: 'Ayakkabılar', name: 'Gri sneaker', sure: true });
  expect(fromPiece({ part: 'all', image: 'x' })).toMatchObject({ category: 'Elbiseler', name: 'Elbise', sure: false });
});

it('accepts a studio picture only when it still shows that sort of thing', () => {
  expect(looksLike('Ayakkabılar', { kinds: [{ kind: 'sneaker', confidence: .6 }, { kind: 'canta', confidence: .4 }] })).toBe(true);
  expect(looksLike('Üstler', { kinds: [{ kind: 'mont', confidence: .7 }] })).toBe(true);
  expect(looksLike('Altlar', { kinds: [{ kind: 'canta', confidence: .7 }, { kind: 'jean', confidence: .3 }] })).toBe(false);
  expect(looksLike('Altlar', {})).toBe(true);
});
