import { BRANDS } from './brands';
import { Category, Garment } from './domain';
import { shopColour, shopKind } from './product-link';

/** A picture on the order page with the words next to it, as the page shows them. */
export type OrderEntry = { image: string; alt: string; lines: string[]; link: string; ratio: number };
/** A purchase to choose. Without a category the phone looks at the picture once it is chosen. */
export type Purchase = { key: string; image: string; name: string; brand?: string; colorName?: string; category?: Category; subtype?: string; returned: boolean; owned: boolean };

/**
 * Runs in the shop's page when the person presses the button, never by itself. It looks at the pictures on that one page
 * and the words in their own box. Nothing is clicked, no other page is opened.
 */
export const READ_ORDERS = `(function () {
  try {
    var out = [], seen = {};
    var source = function (i) {
      var best = i.currentSrc || i.src || '', width = 0;
      (i.getAttribute('srcset') || i.getAttribute('data-srcset') || '').split(/,\\s+/).forEach(function (part) { var bits = part.trim().split(/\\s+/), w = parseFloat(bits[1]) || 0; if (bits[0] && w > width) { width = w; best = bits[0]; } });
      if (!/^(https?:)?\\/\\//.test(best) && !/^\\//.test(best)) best = i.getAttribute('data-src') || '';
      try { return new URL(best, location.href).href; } catch (e) { return ''; }
    };
    var images = Array.prototype.slice.call(document.images).filter(function (i) { var r = i.getBoundingClientRect(); return r.width >= 36 && r.height >= 36 && !i.closest('header, footer, nav'); });
    images.forEach(function (i) {
      var url = source(i), r = i.getBoundingClientRect();
      if (!/^https:/.test(url) || seen[url] || out.length >= 80) return;
      seen[url] = 1;
      var box = i, text = '', link = '';
      // The picture's own box is the largest one that holds no other picture.
      for (var n = i.parentElement, up = 0; n && up < 9; n = n.parentElement, up++) {
        var others = images.filter(function (o) { return o !== i && n.contains(o) && source(o) !== url; });
        if (others.length) break;
        box = n;
        if (n.tagName === 'A' && n.href) link = n.href;
      }
      text = (box.innerText || '').slice(0, 600);
      if (!link && box.querySelector) { var a = box.querySelector('a[href]'); if (a) link = a.href; }
      out.push({ image: url, alt: (i.alt || '').slice(0, 200), lines: text.split('\\n').map(function (l) { return l.trim().slice(0, 160); }).filter(Boolean).slice(0, 14), link: /^https:/.test(link) ? link.slice(0, 500) : '', ratio: r.height / r.width });
    });
    window.ReactNativeWebView.postMessage(JSON.stringify({ kombiqo: 'orders', url: location.href, entries: out }));
  } catch (e) { window.ReactNativeWebView.postMessage(JSON.stringify({ kombiqo: 'orders', url: location.href, entries: [] })); }
})(); true;`;

const low = (value: string) => value.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const RETURNED = /(iade|iptal) (edildi|edilmiştir|tamamlandı|onaylandı)|\b(cancelled|canceled|returned|refunded)\b/;
// Buttons, prices, sizes and people's names also stand next to a product.
const NOISE = /(\btl\b|₺|€|\$|sipariş|teslim|kargo(da|ya| takip)|adet|beden|iade|iptal|değerlendir|tekrar al|sepete|fatura|adres|satıcı|indir|toplam|ödeme|@|\d{5,})/;
const slug = (link: string) => { try { return decodeURIComponent(new URL(link).pathname).split('/').filter(Boolean).pop()?.replace(/\.html?$/, '').replace(/[-_]+/g, ' ').replace(/\b[a-z]{0,2}\d{3,}\b.*$/i, '').trim() ?? ''; } catch { return ''; } };
const tidy = (value: string) => { const text = value.replace(/\s+/g, ' ').replace(/\s*[-–|,]\s*$/, '').trim(), calm = text === text.toLocaleUpperCase('tr') ? low(text) : text; return (calm.charAt(0).toLocaleUpperCase('tr') + calm.slice(1)).slice(0, 60); };

/** What was bought, as far as the page says so. Pictures that are clearly no garment are left out. */
export function readPurchases(entries: OrderEntry[], shop: string, items: Pick<Garment, 'name' | 'brand'>[] = []): Purchase[] {
  const own = new Set(items.map(item => low(item.name))), found = new Map<string, Purchase>();
  for (const entry of entries) {
    if (/\.svg($|\?)|logo|sprite|banner|icon|avatar|placeholder/i.test(entry.image)) continue;
    const words = entry.lines.filter(line => !NOISE.test(low(line)));
    // The page's own line first, then the picture's description, then the address of the product.
    const title = [...words, entry.alt, slug(entry.link)].find(text => text && shopKind(text)), kind = title ? shopKind(title) : undefined;
    // An upright picture in a box of its own may be a garment whose name the page keeps to itself.
    if (!kind && !(entry.ratio >= 1.15 && entry.ratio <= 1.9)) continue;
    const said = entry.lines.map(line => line.match(/^\s*(?:renk|color|colour)\s*[:：]\s*(.+)$/i)?.[1]).find(Boolean);
    const colorName = shopColour(said ?? '') ?? shopColour(title ?? '') ?? words.filter(line => line.length <= 30).map(shopColour).find(Boolean);
    const all = low([...entry.lines, entry.alt].join(' ')), name = kind ? tidy(title!) : '';
    const brand = BRANDS.find(value => new RegExp(`(^|[^\\p{L}])${low(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(low(name ? `${words.join(' ')} ${entry.alt}` : ''))) ?? BRANDS.find(value => low(value) === low(shop));
    const key = name ? `${low(name)}|${colorName ?? ''}` : entry.image;
    if (!found.has(key)) found.set(key, { key, image: entry.image, name, brand, colorName, category: kind?.category, subtype: kind?.subtype, returned: RETURNED.test(all), owned: !!name && own.has(low(name)) });
  }
  return [...found.values()].sort((a, b) => Number(!a.category) - Number(!b.category));
}

/** Order lists show stamps. The same picture is usually kept larger under a slightly different address; the shown one comes last. */
export function largerPictures(url: string): string[] {
  const out: string[] = [];
  try {
    const plain = new URL(url), wide = new URL(url);
    if (/\/mnresize\/-?\d+\/-?\d+\//.test(plain.pathname)) out.push(url.replace(/\/mnresize\/-?\d+\/-?\d+\//, '/mnresize/1200/1800/'));
    let changed = false;
    for (const key of ['w', 'width', 'imwidth', 'wid']) if (/^\d+$/.test(wide.searchParams.get(key) ?? '') && Number(wide.searchParams.get(key)) < 1000) { wide.searchParams.set(key, '1000'); changed = true; }
    if (changed) { for (const key of ['h', 'height', 'hei']) wide.searchParams.delete(key); out.push(wide.href); }
  } catch { /* Only the shown one, then. */ }
  return [...new Set([...out, url])];
}
