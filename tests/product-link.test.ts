import { describe, expect, it } from 'vitest';
import { PageFacts, findLink, pageFacts, readProduct, shopColour, shopKind, shopShade, withColour } from '../src/product-link';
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
    expect(readProduct(page({ data: [group], meta: { 'og:image': 'https://cdn.example.com/bej-1.jpg' } }))).toEqual({ name: 'Yırtık Detay Bej Erkek Triko Kazak', shade: 'Bej', brand: 'Vincent', colorName: 'Ekru', category: 'Üstler', subtype: 'Triko', fabric: 'Triko örgü', images: ['https://cdn.example.com/bej-1.jpg', 'https://cdn.example.com/bej-2.jpg'] });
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
it('puts the colour in front of a name that lacks it', () => {
  expect(withColour('Pileli pantolon', 'Siyah')).toBe('Siyah pileli pantolon');
  expect(withColour('%100 yün örgü hırka', 'Vizon')).toBe('Vizon %100 yün örgü hırka');
  expect(withColour('Haki kargo pantolon', 'Yeşil')).toBe('Haki kargo pantolon');
  expect(withColour('Pileli pantolon')).toBe('Pileli pantolon');
  expect([shopShade('TABA'), shopShade('Black'), shopShade('Siyah | 1234')]).toEqual(['Taba', undefined, 'Siyah']);
});
describe('pages that say little about themselves', () => {
  const tee = { url: 'https://www.zara.com/tr/tr/basic-tisort-p01234567.html', heading: 'REGULAR FIT BASIC TİŞÖRT', pictures: ['https://static.zara.net/1.jpg?w=750', 'https://static.zara.net/1.jpg?w=1500', 'https://static.zara.net/2.jpg'] };
  it('names the product after the page, not after everything the model wears', () => {
    const read = readProduct(page({ ...tee, alts: ['Kırmızı tişört ve bol pantolon giyen erkek model'], about: 'REGULAR FIT BASIC TİŞÖRT\nKIRMIZI | 1234/567\nDIŞ KISIM\n%100 pamuk' }));
    expect(read).toEqual({ name: 'Regular fit basic tişört', shade: 'Kırmızı', brand: 'Zara', colorName: 'Kırmızı', category: 'Üstler', subtype: 'Tişört', fabric: 'Pamuk', images: ['https://static.zara.net/1.jpg?w=1500', 'https://static.zara.net/2.jpg'] });
    expect(readProduct(page({ ...tee, url: 'https://www.zara.com/tr/tr/x-p01234567.html', heading: 'BASIC', meta: { 'og:title': 'BASIC', 'og:image': 'https://static.zara.net/1.jpg' }, alts: ['Kırmızı tişört ve bol pantolon giyen erkek model'] }))?.category).toBe('Üstler');
  });
  it('does not mix up products when the person walks on inside the shop', () => {
    const old = JSON.stringify({ '@type': 'Product', name: 'Yün Palto', color: 'Siyah', image: 'https://static.zara.net/palto.jpg', url: 'https://www.zara.com/tr/tr/palto-p1.html' });
    const read = readProduct(page({ ...tee, moved: true, data: [old], meta: { 'og:title': 'Yün Palto | ZARA', 'og:image': 'https://static.zara.net/palto.jpg' } }))!;
    expect([read.name, read.category, read.images.some(image => image.includes('palto'))]).toEqual(['Regular fit basic tişört', 'Üstler', false]);
  });
  it('offers the products of a look to choose from', () => {
    const offers = ['kaban', 'pantolon'].map(name => ({ link: `https://www.zara.com/tr/tr/${name}-p1.html`, image: `https://static.zara.net/${name}.jpg`, name: name.toUpperCase() }));
    expect(readProduct(page({ url: 'https://www.zara.com/tr/tr/look-p99999999.html', heading: 'LOOK', meta: { 'og:title': 'LOOK | ZARA', 'og:image': 'https://static.zara.net/look.jpg' }, offers }))?.offers?.map(offer => offer.name)).toEqual(['Kaban', 'Pantolon']);
    expect(readProduct(page({ ...tee, offers }))?.offers).toBeUndefined();
  });
  it('leaves colour, size and article number out of the name, and writes a known brand its usual way', () => {
    const named = (name: string) => readProduct(page({ url: 'https://www.zara.com/tr/tr/kaban-p1.html', data: [JSON.stringify({ '@type': 'Product', name, brand: 'ZARA', image: 'https://static.zara.net/1.jpg' })] }))!;
    expect(named('KEMERLİ YÜN KARIŞIMLI KRUVAZE KABAN - Siyah - S (US S)')).toMatchObject({ name: 'Kemerli yün karışımlı kruvaze kaban', brand: 'Zara', category: 'Dış giyim', subtype: 'Kaban' });
    expect(named('Bol Kesim Jean - Açık Mavi - 42').name).toBe('Bol Kesim Jean');
    expect(named('Triko Kazak - Lacivert | 36-38').name).toBe('Triko Kazak');
    expect(named('Basic T-Shirt - Polo Yaka').name).toBe('Basic T-Shirt - Polo Yaka');
  });
  it('never ends a name in the middle of a word', () => {
    expect(readProduct(page({ ...tee, heading: 'Kapüşonlu Fermuarlı Yanları Şeritli Oversize Pamuklu Uzun Kollu Sweatshirt' }))!.name).toBe('Kapüşonlu Fermuarlı Yanları Şeritli Oversize Pamuklu Uzun');
  });
  it('takes only well-formed messages from the page', () => {
    expect(pageFacts({ kombiqo: 'page', url: 'javascript:1' })).toBeUndefined();
    expect(pageFacts(null)).toBeUndefined();
    expect(pageFacts({ kombiqo: 'page', url: 'https://a.com/x', meta: { a: 1, b: 'c' }, pictures: ['x', 2], offers: [{ link: 1 }, null] })).toMatchObject({ meta: { b: 'c' }, pictures: ['x'], offers: [], data: [] });
  });
});
it('understands shop names for colours and garments', () => {
  expect(['Haki', 'Antrasit Melanj', 'BEJ', 'Lacivert', 'Koyu Kahverengi', 'Bilinmeyen'].map(shopColour)).toEqual(['Yeşil', 'Gri', 'Ekru', 'Lacivert', 'Kahve', undefined]);
  const kinds = { 'Slim Fit Jean Pantolon': 'Jean', 'Jean Ceket': 'Ceket', 'Kapüşonlu Sweatshirt': 'Kapüşonlu', 'Kargo Pantolon': 'Kargo pantolon', 'Triko Elbise': 'Elbise', 'Oversize T-Shirt': 'Tişört', 'Polo Yaka Tişört': 'Polo', 'Deri Spor Ayakkabı': 'Sneaker', 'Kaz Tüyü Şişme Mont': 'Şişme mont', 'Gömlek Yaka Elbise': 'Elbise' };
  for (const [name, subtype] of Object.entries(kinds)) { const kind = shopKind(name)!; expect([name, kind.subtype]).toEqual([name, subtype]); expect(SUBTYPES[kind.category]).toContain(kind.subtype); }
  expect(shopKind('Hediye kartı')).toBeUndefined();
});
