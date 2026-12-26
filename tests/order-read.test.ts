import { describe, expect, it } from 'vitest';
import { largerPictures, OrderEntry, readPurchases } from '../src/order-read';
import { SUBTYPES } from '../src/wardrobe-tools';
import { isClosedShop, SHOPS } from '../src/shops';

const entry = (lines: string[], more: Partial<OrderEntry> = {}): OrderEntry => ({ image: `https://cdn.shop.test/${lines.join('-').length}-${lines[0]?.length ?? 0}.jpg`, alt: '', lines, link: '', ratio: 1.5, ...more });

describe('past purchases', () => {
  it('reads name, colour, brand and kind, and leaves the rest of the order alone', () => {
    const [one] = readPurchases([entry(['Sipariş No: 123456789', 'Teslim edildi', 'Mavi', 'Slim Fit Gömlek', 'Renk: Haki', 'Beden: L', '799,99 TL', 'Tekrar al'])], 'Trendyol');
    expect(one).toMatchObject({ name: 'Slim Fit Gömlek', brand: 'Mavi', colorName: 'Yeşil', category: 'Üstler', subtype: 'Gömlek', returned: false, owned: false });
    expect(SUBTYPES['Üstler']).toContain(one.subtype);
    expect(JSON.stringify(one)).not.toMatch(/123456789|799/);
  });
  it('uses the picture’s description or the address when the list shows only stamps', () => {
    const found = readPurchases([entry([], { alt: 'KARGO PANTOLON - Siyah', image: 'https://a.test/1.jpg' }), entry(['1.299,00 TL'], { link: 'https://www.zara.com/tr/tr/yunlu-kaban-p08073341.html', image: 'https://a.test/2.jpg' })], 'Zara');
    expect(found.map(item => [item.name, item.category, item.brand, item.colorName])).toEqual([['KARGO PANTOLON - Siyah', 'Altlar', 'Zara', 'Siyah'], ['Yunlu kaban', 'Dış giyim', 'Zara', undefined]]);
  });
  it('reads only the first garment of a picture’s description', () => {
    expect(readPurchases([entry([], { alt: 'Kırmızı kısa kollu tişört ve bol siyah pantolon giyen erkek' })], 'Zara')[0]).toMatchObject({ name: 'Kırmızı kısa kollu tişört', category: 'Üstler', colorName: 'Kırmızı' });
  });
  it('marks returns and pieces already in the wardrobe, and shows a product once', () => {
    const shirt = entry(['Beyaz Tişört', 'İade edildi'], { image: 'https://a.test/1.jpg' });
    const found = readPurchases([shirt, { ...shirt, image: 'https://a.test/1b.jpg' }, entry(['Mavi Jean', 'İade et'], { image: 'https://a.test/2.jpg' })], 'Koton', [{ name: 'Mavi jean' }]);
    expect(found.map(item => [item.name, item.returned, item.owned])).toEqual([['Beyaz Tişört', true, false], ['Mavi Jean', false, true]]);
  });
  it('leaves out logos and pictures that are no garment, and puts nameless ones last', () => {
    const found = readPurchases([entry([], { image: 'https://a.test/urun/9.jpg' }), entry(['Kablosuz Kulaklık'], { ratio: 1, image: 'https://a.test/3.jpg' }), entry(['Triko Kazak'], { image: 'https://a.test/logo.png' }), entry(['Triko Kazak'], { image: 'https://a.test/4.jpg' })], 'H&M');
    expect(found.map(item => item.name)).toEqual(['Triko Kazak', '']);
    expect(found[1].category).toBeUndefined();
  });
});
it('asks for the larger picture first and keeps the shown one as the last resort', () => {
  expect(largerPictures('https://cdn.dsmcdn.com/mnresize/128/192/ty1/a.jpg')).toEqual(['https://cdn.dsmcdn.com/mnresize/1200/1800/ty1/a.jpg', 'https://cdn.dsmcdn.com/mnresize/128/192/ty1/a.jpg']);
  expect(largerPictures('https://static.zara.net/a.jpg?ts=1&w=120')).toEqual(['https://static.zara.net/a.jpg?ts=1&w=1000', 'https://static.zara.net/a.jpg?ts=1&w=120']);
  expect(largerPictures('https://a.test/a.jpg')).toEqual(['https://a.test/a.jpg']);
});
it('offers shops over https and never Amazon', () => {
  for (const shop of SHOPS) { expect(shop.url).toMatch(/^https:/); expect(isClosedShop(shop.url)).toBe(false); }
  expect(['https://www.amazon.com.tr/', 'https://amazon.de/x', 'bozuk'].every(isClosedShop)).toBe(true);
});
