import { describe, expect, it } from 'vitest';
import { GOOGLE_HOME, passFor, placeFor, searchFor, sells, shortAddress } from '../src/shop-browser';

describe('the shop browser', () => {
  it('goes to what the person typed', () => {
    expect(placeFor('google.com')).toBe(GOOGLE_HOME);
    expect(placeFor('https://www.google.com/')).toBe('https://www.google.com/');
    expect(placeFor('zara')).toBe('https://www.zara.com/tr/');
    expect(placeFor('Pull&Bear')).toBe('https://www.pullandbear.com/tr/');
    expect(placeFor('butigim.com.tr')).toBe('https://butigim.com.tr/');
    expect(placeFor('Şuna bak https://www.mavi.com/p/123')).toBe('https://www.mavi.com/p/123');
    expect(placeFor('siyah pileli pantolon')).toContain('google.com/search?q=siyah+pileli+pantolon+%28site%3Azara.com');
    expect(placeFor('  ')).toBeUndefined();
  });
  it('keeps every Google search among the shops', () => {
    expect(passFor(GOOGLE_HOME)).toBe('open');
    expect(passFor(searchFor('triko'))).toBe('open');
    expect(passFor('https://www.google.com/search?q=triko&source=hp')).toEqual({ to: searchFor('triko') });
    expect(passFor('https://www.google.com.tr/search?q=triko')).toEqual({ to: searchFor('triko') });
    // Another word typed behind the limit does not pile the limits up.
    const again = passFor(`https://www.google.com/search?${new URLSearchParams({ q: `${new URL(searchFor('triko')).searchParams.get('q')} hardal` })}`);
    expect(again).toEqual({ to: searchFor('triko hardal') });
    expect(passFor('https://www.google.com/url?q=https://www.zara.com/tr/tr/x-p1.html&sa=U')).toEqual({ to: 'https://www.zara.com/tr/tr/x-p1.html' });
    expect(passFor('https://www.google.com/maps')).toBe('closed');
  });
  it('opens shops, looks at other sites first, and keeps the closed ones closed', () => {
    expect(passFor('https://m.trendyol.com/x-p-1')).toBe('open');
    expect(passFor('https://notzara.com/')).toBe('check');
    for (const url of ['https://www.amazon.com.tr/dp/1', 'http://zara.com/', 'zara://x', 'https://pornsite.com/', 'nonsense']) expect(passFor(url)).toBe('closed');
    expect(shortAddress('https://www.zara.com/tr/tr/x-p1.html')).toBe('zara.com');
  });
  it('tells a shop from another page', () => {
    const page = { url: 'https://butik.com/', title: 'Butik', refused: false, meta: {}, data: [], pictures: [] };
    expect(sells(page)).toBe(false);
    expect(sells({ ...page, sells: true })).toBe(true);
    expect(sells({ ...page, meta: { 'og:type': 'product' } })).toBe(true);
    expect(sells({ ...page, sells: true, meta: { rating: 'adult' } })).toBe(false);
  });
});
