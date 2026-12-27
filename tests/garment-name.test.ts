import { describe, expect, it } from 'vitest';
import { fromEvidence, fromPiece } from '../src/analysis-domain';
import { describe as called, shadeOf } from '../src/garment-name';

const all = (rgb: number[]) => Array.from({ length: 30 }, () => [...rgb, 255]).flat();
const seen = (kind: string, rgb: number[], more: object = {}) => fromEvidence({ kinds: [{ kind, confidence: .8 }], pixels: all(rgb), ...more });

describe('what a garment is called', () => {
  it('never calls a long knitted top a tee', () => {
    const jumper = { traits: { knit: .8, long: .99, graphic: .62 }, text: ['Cherish'] };
    expect(seen('tisort', [38, 38, 42], jumper)).toMatchObject({ name: 'Siyah yazılı triko', subtype: 'Triko', colorName: 'Siyah' });
    expect(seen('tisort', [38, 38, 42], { traits: { knit: .1, long: .95 } })).toMatchObject({ name: 'Siyah uzun kollu tişört', subtype: 'Tişört' });
    expect(fromEvidence({ pixels: all([236, 230, 214]), kinds: [{ kind: 'triko', confidence: .33 }, { kind: 'tisort', confidence: .3 }, { kind: 'sweat', confidence: .2 }], traits: { knit: .72, long: .98 } })).toMatchObject({ subtype: 'Triko' });
  });
  it('puts shade, cut and fabric into the name and keeps the colour that outfits work with', () => {
    expect(seen('triko', [200, 152, 44], { traits: { long: .9 } })).toMatchObject({ name: 'Hardal triko', colorName: 'Sarı', shade: 'Hardal' });
    expect(seen('triko', [212, 190, 160], { traits: { short: .95, knit: .9 } })).toMatchObject({ name: 'Bej triko tişört', subtype: 'Triko' });
    expect(seen('jean', [74, 118, 172], { legs: [.88, .86] })).toMatchObject({ name: 'Mavi straight jean' });
    expect(seen('jean', [104, 72, 50], { legs: [1.05, 1.0] })).toMatchObject({ name: 'Kahve baggy jean', fit: 'Bol' });
    expect(seen('pantolon', [30, 30, 32], { legs: [1.02, 1.05] })).toMatchObject({ name: 'Siyah bol paça pantolon' });
    expect(seen('ceket', [30, 30, 32], { traits: { leather: .95, plain: .9 } })).toMatchObject({ name: 'Siyah deri ceket', subtype: 'Deri ceket' });
    expect(seen('gomlek', [201, 212, 226], { traits: { stripe: .96, long: .9 } })).toMatchObject({ name: 'Mavi çizgili gömlek' });
  });
  it('says nothing about the cut when it is between two, or not seen', () => {
    expect(called({ noun: 'jean', subtype: 'Jean' }, {}, [.7, .6])).toMatchObject({ noun: 'jean', fit: undefined });
    expect(called({ noun: 'jean', subtype: 'Jean' }, {}, []).noun).toBe('jean');
    expect(called({ noun: 'triko', subtype: 'Triko' }, { stripe: .6, graphic: .4 }).noun).toBe('triko');
  });
  it('only uses shades of the same colour', () => {
    expect([shadeOf('Kahve', [184, 138, 90]), shadeOf('Yeşil', [112, 106, 72]), shadeOf('Gri', [80, 82, 85]), shadeOf('Yok', [1, 2, 3])]).toEqual(['Camel', 'Haki', 'Antrasit', 'Yok']);
  });
  it('names the pieces of a mirror photo the same way', () => {
    expect(fromPiece({ part: 'upper', image: 'x', kinds: [{ kind: 'tisort', confidence: .8 }], pixels: all([200, 152, 44]), traits: { knit: .8, long: .95 } })).toMatchObject({ name: 'Hardal triko', subtype: 'Triko', colorName: 'Sarı' });
  });
});
