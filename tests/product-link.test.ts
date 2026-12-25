import { describe, expect, it } from 'vitest';
import { findLink, PageFacts, readProduct, shopColour, shopKind } from '../src/product-link';
import { SUBTYPES } from '../src/wardrobe-tools';

const page = (facts: Partial<PageFacts>): PageFacts => ({ url: 'https://www.boyner.com.tr/bej-erkek-triko-kazak-p-15520450', title: '', refused: false, meta: {}, data: [], pictures: [], ...facts });

describe('finding the link', () => {
  it('takes the address out of a shared text', () => {
    expect(findLink('Şuna bak: https://www.zara.com/tr/tr/deri-ceket-p05388750.html?v1=1.')).toBe('https://www.zara.com/tr/tr/deri-ceket-p05388750.html?v1=1');
    expect(findLink('www.mavi.com/kargo-pantolon/p/123')).toBe('https://www.mavi.com/kargo-pantolon/p/123');
    expect(findLink('http://www.mavi.com/a/p/1')).toMatch(/^https:/);
  });
  it('refuses what is not a public web page', () => {
    for (const text of ['', 'siyah kazak', 'javascript:alert(1)', 'https://localhost/x', 'https://192.168.1.1/x', 'https://evim.local/x', 'https://ad:sifre@zara.com/x', 'https://zara.com:8080/x', 'file:///etc/passwd']) expect(findLink(text)).toBeUndefined();
  });
});
describe('reading the product', () => {
  const group = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ProductGroup', name: 'Yırtık Detay Triko Kazak', brand: { '@type': 'Brand', name: 'Vincent' }, hasVariant: [
    { '@type': 'Product', name: 'Yırtık Detay Siyah Erkek Triko Kazak', color: 'Siyah', url: 'https://www.boyner.com.tr/siyah-p-1', image: 'https://cdn.example.com/siyah.jpg' },
    { '@type': 'Product', name: 'Yırtık Detay Bej Erkek Triko Kazak', color: 'Bej', url: 'https://www.boyner.com.tr/bej-erkek-triko-kazak-p-15520450', image: ['https://cdn.example.com/bej-1.jpg', 'https://cdn.example.com/bej-2.jpg'] }] });
  it('takes the colour whose page is open, not the first one', () => {
    expect(readProduct(page({ data: [group], meta: { 'og:image': 'https://cdn.example.com/bej-1.jpg' } }))).toEqual({ name: 'Yırtık Detay Bej Erkek Triko Kazak', brand: 'Vincent', colorName: 'Ekru', category: 'Üstler', subtype: 'Triko', images: ['https://cdn.example.com/bej-1.jpg', 'https://cdn.example.com/bej-2.jpg'] });
  });
  it('manages with the preview picture and title alone, and knows the shop', () => {
    expect(readProduct(page({ url: 'https://www.zara.com/tr/tr/x-p1.html', meta: { 'og:title': 'RELAXED FIT DERİ CEKET | ZARA', 'og:image': '//static.zara.net/a.jpg' } }))).toMatchObject({ brand: 'Zara', category: 'Dış giyim', subtype: 'Deri ceket', images: ['https://static.zara.net/a.jpg'] });
  });
  it('says nothing when the shop turned us away, the page is no product, or its data is broken', () => {
    expect(readProduct(page({ refused: true, title: 'Access Denied', meta: { 'og:image': 'https://a.com/a.jpg' } }))).toBeUndefined();
    expect(readProduct(page({ title: 'Erkek kazak', pictures: ['https://a.com/a.jpg'] }))).toBeUndefined();
    expect(readProduct(page({ data: ['{"@type":"Product"'] }))).toBeUndefined();
    expect(readProduct(page({ data: ['{"@type":"Product","name":"Kazak","image":"javascript:1"}'] }))).toBeUndefined();
  });
});
it('understands shop names for colours and garments', () => {
  expect(['Haki', 'Antrasit Melanj', 'BEJ', 'Lacivert', 'Koyu Kahverengi', 'Bilinmeyen'].map(shopColour)).toEqual(['Yeşil', 'Gri', 'Ekru', 'Lacivert', 'Kahve', undefined]);
  const kinds = { 'Slim Fit Jean Pantolon': 'Jean', 'Jean Ceket': 'Ceket', 'Kapüşonlu Sweatshirt': 'Kapüşonlu', 'Kargo Pantolon': 'Kargo pantolon', 'Triko Elbise': 'Elbise', 'Oversize T-Shirt': 'Tişört', 'Polo Yaka Tişört': 'Polo', 'Deri Spor Ayakkabı': 'Sneaker', 'Kaz Tüyü Şişme Mont': 'Şişme mont', 'Gömlek Yaka Elbise': 'Elbise' };
  for (const [name, subtype] of Object.entries(kinds)) { const kind = shopKind(name)!; expect([name, kind.subtype]).toEqual([name, subtype]); expect(SUBTYPES[kind.category]).toContain(kind.subtype); }
  expect(shopKind('Hediye kartı')).toBeUndefined();
});
