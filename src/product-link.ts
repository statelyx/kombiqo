import { BRANDS } from './brands';
import { Category } from './domain';

/** What a shop's product page says about the product. */
export type Product = { name?: string; brand?: string; colorName?: string; category?: Category; subtype?: string; images: string[] };
/** What the page sends back: its own description of the product, for search engines and link previews. */
export type PageFacts = { url: string; title: string; refused: boolean; meta: Record<string, string>; data: string[]; pictures: string[] };

/** The first web address in a text. Shops add words around it when a product is shared. */
export function findLink(text: string): string | undefined {
  const found = text.match(/\bhttps?:\/\/[^\s<>"']+/i)?.[0] ?? text.trim().match(/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/[^\s<>"']+$/i)?.[0];
  if (!found) return undefined;
  try {
    const url = new URL(/^https?:/i.test(found) ? found.replace(/^http:/i, 'https:').replace(/[),.;!]+$/, '') : `https://${found}`);
    // A name with a dot, not an address inside somebody's own network.
    return url.username || url.port || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(url.hostname) || /\.(local|internal|lan)$/i.test(url.hostname) ? undefined : url.href;
  } catch { return undefined; }
}

/**
 * Runs inside the product page the person opened. It reads what the page publishes about itself and changes nothing.
 * Pictures come last: the large ones on the page, in case the page has no product data.
 */
export const READ_PAGE = `(function () {
  function read() {
    try {
      var meta = {};
      document.querySelectorAll('meta[property], meta[name]').forEach(function (m) {
        var key = (m.getAttribute('property') || m.getAttribute('name') || '').toLowerCase();
        if (/^(og:(title|image|image:secure_url|site_name)|twitter:image|product:(brand|color)|robots)$/.test(key) && m.content && !meta[key]) meta[key] = String(m.content).slice(0, 2000);
      });
      var data = [];
      document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { if (/Product/.test(s.textContent) && data.length < 6) data.push(s.textContent.slice(0, 200000)); });
      var pictures = [];
      Array.prototype.slice.call(document.images).forEach(function (i) {
        if (i.naturalWidth >= 300 && i.naturalHeight >= 300 && /^https:/.test(i.currentSrc || i.src) && pictures.length < 12) pictures.push(i.currentSrc || i.src);
      });
      var title = document.title || '';
      window.ReactNativeWebView.postMessage(JSON.stringify({ url: location.href, title: title.slice(0, 300), refused: /access denied|just a moment|attention required|captcha/i.test(title), meta: meta, data: data, pictures: pictures }));
    } catch (e) { /* The person can still copy the picture themselves. */ }
  }
  read(); setTimeout(read, 1500); setTimeout(read, 4000);
})(); true;`;

const text = (value: unknown, limit = 200) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit) : '';
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];
const picture = (value: unknown, base: string): string | undefined => {
  const source = text(value && typeof value === 'object' ? (value as any).contentUrl ?? (value as any).url : value, 2000);
  try { const url = new URL(source.replace(/&amp;/g, '&'), base); return source && url.protocol === 'https:' && !/\.svg($|\?)|logo|sprite|placeholder/i.test(url.href) ? url.href : undefined; } catch { return undefined; }
};
const isType = (value: any, type: string) => list(value?.['@type']).includes(type);
/** Every object of a type, wherever the page nests it. */
function find(value: unknown, type: string, depth = 0): any[] {
  if (!value || typeof value !== 'object' || depth > 6) return [];
  if (Array.isArray(value)) return value.slice(0, 60).flatMap(entry => find(entry, type, depth + 1));
  return [...(isType(value, type) ? [value] : []), ...Object.values(value).flatMap(entry => find(entry, type, depth + 1))];
}

const low = (value: string) => ` ${value.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}%]+/gu, ' ').trim()} `;
// Shops use far more colour names than the wardrobe. The first match wins, so the special names come first.
const COLOURS: [RegExp, string][] = [
  [/ (lacivert|navy|indigo) /, 'Lacivert'], [/ (haki|khaki|zeytin|yeşil|yesil|green|mint|nane|çağla|petrol yeşili|olive) /, 'Yeşil'], [/ (antrasit|gri|grey|gray|füme|gümüş|melanj) /, 'Gri'],
  [/ (bordo|burgundy|vişne|mürdüm) /, 'Bordo'], [/ (ekru|bej|beige|krem|taş|stone|kum|ecru|vizon|ten|kemik|bone|cream) /, 'Ekru'], [/ (kahve|kahverengi|camel|taba|brown|deve tüyü|çikolata|tütün|tan) /, 'Kahve'],
  [/ (siyah|black) /, 'Siyah'], [/ (beyaz|white) /, 'Beyaz'], [/ (mavi|blue|turkuaz|petrol|saks) /, 'Mavi'], [/ (pembe|pink|pudra|fuşya|gül kurusu) /, 'Pembe'], [/ (kırmızı|red) /, 'Kırmızı'],
  [/ (turuncu|orange|kiremit|mercan) /, 'Turuncu'], [/ (sarı|yellow|hardal) /, 'Sarı'], [/ (mor|lila|purple|lavanta) /, 'Mor'],
];
// The noun comes last in Turkish product names, so the latest match in the name decides.
const NOUNS: [RegExp, Category, string?][] = [
  [/ (polo yaka tişört|polo yaka t shirt|polo) /, 'Üstler', 'Polo'], [/ (t ?shirt|tişört|tshirt|tişort|atlet|body) /, 'Üstler', 'Tişört'], [/ (bluz|blouse|top) /, 'Üstler', 'Bluz'], [/ (gömlek|gömleği|shirt) /, 'Üstler', 'Gömlek'],
  [/ (kazak|kazağı|triko|süveter|sweater) /, 'Üstler', 'Triko'], [/ (hırka|hırkası|cardigan) /, 'Üstler', 'Hırka'], [/ (sweatshirt|sweat) /, 'Üstler', 'Sweatshirt'], [/ (hoodie|kapüşonlu sweatshirt|kapüşonlu) /, 'Üstler', 'Kapüşonlu'], [/ (yelek|yeleği) /, 'Üstler', 'Yelek'], [/ (tunik) /, 'Üstler', 'Tunik'],
  [/ (jean|jeans|kot) /, 'Altlar', 'Jean'], [/ (pantolon|pantolonu|trousers|chino) /, 'Altlar', 'Pantolon'], [/ (kargo pantolon) /, 'Altlar', 'Kargo pantolon'], [/ (jean pantolon|kot pantolon) /, 'Altlar', 'Jean'], [/ (etek|eteği|skirt) /, 'Altlar', 'Etek'], [/ (şort|şortu|bermuda|shorts) /, 'Altlar', 'Şort'], [/ (tayt|taytı|legging|leggings) /, 'Altlar', 'Tayt'], [/ (eşofman|eşofmanı|jogger) /, 'Altlar', 'Eşofman altı'],
  [/ (blazer) /, 'Dış giyim', 'Blazer'], [/ (ceket|ceketi|jacket) /, 'Dış giyim', 'Ceket'], [/ (deri ceket|biker ceket) /, 'Dış giyim', 'Deri ceket'], [/ (yağmurluk) /, 'Dış giyim', 'Yağmurluk'], [/ (bomber ceket|bomber) /, 'Dış giyim', 'Bomber'], [/ (mont|montu|parka) /, 'Dış giyim', 'Mont'], [/ (şişme mont) /, 'Dış giyim', 'Şişme mont'], [/ (kaban|kabanı|palto|coat) /, 'Dış giyim', 'Kaban'], [/ (trençkot|trenç) /, 'Dış giyim', 'Trençkot'],
  [/ (sneaker|spor ayakkabı|spor ayakkabısı) /, 'Ayakkabılar', 'Sneaker'], [/ (loafer|makosen) /, 'Ayakkabılar', 'Loafer'], [/ (bot|botu|boot) /, 'Ayakkabılar', 'Bot'], [/ (çizme|çizmesi) /, 'Ayakkabılar', 'Çizme'], [/ (postal) /, 'Ayakkabılar', 'Postal'], [/ (klasik ayakkabı|oxford|derby) /, 'Ayakkabılar', 'Klasik ayakkabı'], [/ (sandalet|terlik) /, 'Ayakkabılar', 'Sandalet'], [/ (babet) /, 'Ayakkabılar', 'Babet'], [/ (topuklu|stiletto) /, 'Ayakkabılar', 'Topuklu'], [/ (ayakkabı|ayakkabısı) /, 'Ayakkabılar'],
  [/ (elbise|elbisesi|dress) /, 'Elbiseler', 'Elbise'], [/ (tulum) /, 'Elbiseler', 'Tulum'], [/ (sırt çantası) /, 'Çantalar', 'Sırt çantası'], [/ (omuz çantası) /, 'Çantalar', 'Omuz çantası'], [/ (çanta|çantası) /, 'Çantalar'],
  [/ (kemer) /, 'Aksesuarlar', 'Kemer'], [/ (şal) /, 'Aksesuarlar', 'Şal'], [/ (eşarp|fular) /, 'Aksesuarlar', 'Eşarp'], [/ (şapka|bere|kep) /, 'Aksesuarlar', 'Şapka'], [/ (gözlük|gözlüğü) /, 'Aksesuarlar', 'Gözlük'],
];
export const shopColour = (value: string) => COLOURS.find(([pattern]) => pattern.test(low(value)))?.[1];
export function shopKind(value: string): { category: Category; subtype?: string } | undefined {
  const name = low(value.split(/\s[-–|]\s/)[0]);
  // A jean jacket is a jacket and a sweatshirt dress a dress: take the match that ends last, and the longer one of two that end together.
  let best: { end: number; length: number; category: Category; subtype?: string } | undefined;
  for (const [pattern, category, subtype] of NOUNS) for (const match of name.matchAll(new RegExp(`(?=${pattern.source})`, 'g'))) {
    const length = name.slice(match.index).match(pattern)![0].length, end = match.index + length;
    if (!best || end > best.end || (end === best.end && length > best.length)) best = { end, length, category, subtype };
  }
  return best && { category: best.category, subtype: best.subtype };
}

/** Turns the page's description into a product. Undefined when the page shows none, or turned the visitor away. */
export function readProduct(facts: PageFacts): Product | undefined {
  if (facts.refused || !facts.url) return undefined;
  const parsed = facts.data.flatMap(entry => { try { return [JSON.parse(entry)]; } catch { return []; } });
  const products = find(parsed, 'Product'), group = find(parsed, 'ProductGroup')[0];
  const path = (value: unknown) => { try { return new URL(text(value, 2000), facts.url).pathname; } catch { return ''; } };
  const here = new URL(facts.url).pathname;
  const own = products.find(entry => (entry.url || entry['@id']) && path(entry.url ?? entry['@id']) === here) ?? products[0] ?? group;
  const cover = picture(facts.meta['og:image:secure_url'] ?? facts.meta['og:image'] ?? facts.meta['twitter:image'], facts.url);
  // Without product data a page may be a list or the front page: its cover is then not a product.
  if (!own && !cover) return undefined;
  const title = text(own?.name) || text(group?.name) || text(facts.meta['og:title'] ?? facts.title).split(/\s[|–]\s/)[0];
  const maker = (entry: any) => text(entry?.brand && typeof entry.brand === 'object' ? entry.brand.name : entry?.brand, 40);
  const known = BRANDS.find(brand => low(facts.meta['og:site_name'] ?? '').includes(low(brand)) || low(new URL(facts.url).hostname.replace(/\./g, ' ')).includes(low(brand)));
  const kind = shopKind(title) ?? shopKind(decodeURIComponent(here).replace(/[-/]/g, ' '));
  const images = [...list(own?.image).map(entry => picture(entry, facts.url)), cover, ...list(group?.image).map(entry => picture(entry, facts.url)), ...facts.pictures.map(entry => picture(entry, facts.url))]
    .filter((entry): entry is string => !!entry);
  if (!images.length) return undefined;
  return {
    name: title ? title.replace(/\s*-\s*\d{5,}\s*$/, '').slice(0, 60) : undefined, brand: maker(own) || maker(group) || text(facts.meta['product:brand'], 40) || known || undefined,
    colorName: shopColour(text(own?.color)) ?? shopColour(facts.meta['product:color'] ?? '') ?? shopColour(title) ?? shopColour(facts.title),
    category: kind?.category, subtype: kind?.subtype, images: [...new Set(images)].slice(0, 8),
  };
}
