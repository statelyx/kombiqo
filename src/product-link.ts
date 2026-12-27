import { BRANDS } from './brands';
import { Category } from './domain';
import { fabricIn } from './fabrics';

/** Another product shown on a page, with the way to its own page. */
export type Offer = { link: string; image: string; name?: string };
/** What a shop's product page says about the product. `offers`: the page shows several products, such as a whole look. */
export type Product = { name?: string; brand?: string; colorName?: string; /** The shop's own word for the colour. */ shade?: string; category?: Category; subtype?: string; fabric?: string; images: string[]; offers?: Offer[] };
/**
 * What the page sends back. `meta` and `data` are its own description of the product, for search engines and link previews;
 * `moved` says that the person has walked on inside the shop since, so that description may belong to an earlier product.
 */
export type PageFacts = { url: string; title: string; refused: boolean; meta: Record<string, string>; data: string[]; pictures: string[]; moved?: boolean; heading?: string; about?: string; alts?: string[]; offers?: Offer[]; /** There is a basket and a price: this is a shop. */ sells?: boolean };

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
 * Runs inside the shop's page the person opened. It reads what the page shows and publishes about itself; nothing is clicked.
 * Shops load the lower pictures only once they are near the screen, and the picture of the product alone is usually among
 * those. `walk` therefore runs down the pictures once and comes back to where the person was.
 */
export const readPage = (walk: boolean) => `(function () {
  var WALK = ${walk};
  var source = function (i) {
    var best = '', width = 0, take = function (set) { (set || '').split(/,\\s+/).forEach(function (part) { var bits = part.trim().split(/\\s+/), w = parseFloat(bits[1]) || 1; if (bits[0] && w > width && w <= 2600) { width = w; best = bits[0]; } }); };
    var frame = i.parentElement && i.parentElement.tagName === 'PICTURE' ? i.parentElement : null;
    if (frame) Array.prototype.slice.call(frame.querySelectorAll('source')).forEach(function (s) { take(s.getAttribute('srcset') || s.getAttribute('data-srcset')); });
    take(i.getAttribute('srcset') || i.getAttribute('data-srcset'));
    best = best || i.getAttribute('data-src') || i.currentSrc || i.src || '';
    if (/^data:|transparent|blank|placeholder|spinner/i.test(best)) best = i.currentSrc || '';
    try { return new URL(best, location.href).href; } catch (e) { return ''; }
  };
  function read() {
    try {
      var meta = {};
      document.querySelectorAll('meta[property], meta[name]').forEach(function (m) {
        var key = (m.getAttribute('property') || m.getAttribute('name') || '').toLowerCase();
        if (/^(og:(title|type|image|image:secure_url|site_name|description)|description|rating|twitter:image|product:(brand|color|material)|robots)$/.test(key) && m.content && !meta[key]) meta[key] = String(m.content).slice(0, 2000);
      });
      var data = [];
      document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { if (/Product/.test(s.textContent) && data.length < 6) data.push(s.textContent.slice(0, 200000)); });
      var pictures = [], alts = [], offers = [], met = {};
      Array.prototype.slice.call(document.images).forEach(function (i) {
        if (i.closest('header, footer, nav')) return;
        var url = source(i), r = i.getBoundingClientRect(), a = i.closest('a[href]'), away = '';
        if (!/^https:/.test(url) || met[url]) return;
        // A picture that leads to another page shows another product.
        try { var to = a && new URL(a.href, location.href); if (to && /^https:$/.test(to.protocol) && to.hostname === location.hostname && to.pathname !== location.pathname && !/\\.(jpe?g|png|webp|avif)$/i.test(to.pathname)) away = to.href; } catch (e) {}
        if (away) {
          if (r.width < 40 || r.height < 40 || offers.length >= 12 || offers.some(function (o) { return o.link === away; })) return;
          var box = a, up = 0; while (box.parentElement && up++ < 3 && !(box.innerText || '').trim() && !box.parentElement.querySelector('h1') && box.parentElement.querySelectorAll('a[href] img').length < 2) box = box.parentElement;
          offers.push({ link: away, image: url, name: ((box.innerText || '').split('\\n').map(function (l) { return l.trim(); }).filter(function (l) { return l.length > 3 && !/\\d[.,]\\d\\d|₺|\\bTL\\b/.test(l); })[0] || i.alt || '').slice(0, 120) });
        } else if ((i.naturalWidth >= 300 && i.naturalHeight >= 300) || (r.width >= 200 && r.height >= 240)) {
          met[url] = 1; if (pictures.length < 16) { pictures.push(url); if (i.alt && alts.length < 4) alts.push(i.alt.slice(0, 300)); }
        }
      });
      var words = (document.body.innerText || '').slice(0, 60000);
      var basket = /sepet|add to (cart|bag|basket)/i.test(words) || !!document.querySelector('a[href*="sepet"], a[href*="cart"], a[href*="basket"], a[href*="checkout"], [aria-label*="sepet" i], [aria-label*="cart" i], [aria-label*="basket" i]');
      var sells = basket && /(₺|€|£|\\$)\\s?\\d|\\d[\\d.,]*\\s?(₺|TL\\b|TRY\\b|€|EUR\\b|£|USD\\b)/.test(words);
      var h = document.querySelector('main h1') || document.querySelector('h1'), first = '', title = document.title || '';
      try { first = new URL(performance.getEntriesByType('navigation')[0].name).pathname; } catch (e) {}
      window.ReactNativeWebView.postMessage(JSON.stringify({ kombiqo: 'page', url: location.href, title: title.slice(0, 300), refused: /access denied|just a moment|attention required|captcha/i.test(title), meta: meta, data: data, pictures: pictures, alts: alts, offers: offers, sells: sells, moved: !!first && first !== location.pathname, heading: h ? (h.innerText || '').trim().slice(0, 200) : '', about: ((document.querySelector('main') || document.body).innerText || '').slice(0, 8000) }));
    } catch (e) { if (WALK) window.ReactNativeWebView.postMessage(JSON.stringify({ kombiqo: 'page', url: location.href, title: '' })); }
  }
  if (!WALK) { read(); setTimeout(read, 1500); setTimeout(read, 4000); return; }
  var from = window.scrollY, step = 0, high = window.innerHeight;
  (function on() {
    if (step < 9 && from + step * high < document.documentElement.scrollHeight - high) { step++; window.scrollTo(0, step * high * .9); setTimeout(on, 170); }
    else setTimeout(function () { read(); window.scrollTo(0, from); }, 250);
  })();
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
/** The shop's own word for the colour, where it is a Turkish one: "Taba", "Vizon". */
export function shopShade(value: string): string | undefined {
  const word = COLOURS.map(([pattern]) => low(value).match(pattern)?.[1]).find(Boolean);
  return word && !/^(navy|indigo|khaki|green|mint|olive|gr[ea]y|burgundy|beige|stone|ecru|bone|cream|brown|tan|black|white|blue|pink|red|orange|yellow|purple|ten|melanj|kum|kemik)$/.test(word) ? word.charAt(0).toLocaleUpperCase('tr') + word.slice(1) : undefined;
}
/** Shops often leave the colour out of the name, because it is chosen beside it. In a wardrobe it comes first: "Siyah pileli pantolon". */
export function withColour(name: string, shade?: string): string {
  const first = name.split(' ')[0];
  if (!shade || !name || shopColour(name)) return name;
  const rest = /^\p{Lu}[\p{Ll}\d-]*$/u.test(first) && !BRANDS.some(brand => low(name).startsWith(low(brand))) ? name.charAt(0).toLocaleLowerCase('tr') + name.slice(1) : name;
  return `${shade} ${rest}`.length > 60 ? name : `${shade} ${rest}`;
}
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

// Turkish shops mix in English words, whose capital I is an i and not an ı.
const ENGLISH = /^(fit|slim|basic|skinny|chino|midi|mini|maxi|wide|print|printed|striped?|biker|limited|edition|knit|technical|straight|high|pique|denim|viscose|linen|hoodie|cardigan|trim|zip|ribbed|rib|vintage|classic|signature|active|suit|t-?shirt|sweatshirt|shirt|bikini|jogging|training|running|collection|origins|silk|satin|tie|dye|cashmere|regular)$/;
const calmer = (word: string) => { const english = word.toLowerCase(); return ENGLISH.test(english) ? english : word.toLocaleLowerCase('tr'); };
const LOUD = (value: string) => value.length > 3 && value === value.toLocaleUpperCase('tr');
const SIZE = /^(?:(?:beden|size)\s*:?\s*)?(?:\d?x{0,3}[sml]|xx?s|\d{1,3}(?:[-/]\d{1,3})?|std|standart|tek beden|one size)(?:\s*\([^)]*\))?$/i;
/** Shops add the chosen colour, size and article number behind the name. */
function bareName(value: string): string {
  const parts = value.replace(/\s+/g, ' ').trim().split(/\s+[-–|/]\s+/);
  while (parts.length > 1) { const last = parts[parts.length - 1]; if (SIZE.test(last) || /^[\d/. ]{4,}$/.test(last) || (shopColour(last) && !shopKind(last) && last.split(' ').length < 4)) parts.pop(); else break; }
  return parts.join(' - ');
}
/** Shop names in capitals read calmer in sentence case, and never end in the middle of a word. */
export function productName(value: string): string {
  const plain = bareName(value), calm = LOUD(plain) ? plain.split(' ').map(calmer).join(' ') : plain;
  const short = calm.length > 60 ? calm.slice(0, 61).replace(/[\s,;-]+\S*$/, '') : calm;
  return short.charAt(0).toLocaleUpperCase('tr') + short.slice(1);
}
const words = (value: unknown, most: number) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string').slice(0, most) : [];
/** Checks a message from the page. Anything may post there, so only what has the right form is taken. */
export function pageFacts(value: any): PageFacts | undefined {
  if (value?.kombiqo !== 'page' || typeof value.url !== 'string' || !/^https:/.test(value.url)) return undefined;
  const offers = (Array.isArray(value.offers) ? value.offers : []).filter((offer: any) => typeof offer?.link === 'string' && typeof offer.image === 'string').slice(0, 12).map((offer: any) => ({ link: offer.link, image: offer.image, name: String(offer.name ?? '') }));
  return {
    url: value.url, title: String(value.title ?? ''), refused: value.refused === true, meta: value.meta && typeof value.meta === 'object' ? Object.fromEntries(Object.entries(value.meta).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : {},
    data: words(value.data, 6), pictures: words(value.pictures, 16), alts: words(value.alts, 4), offers, sells: value.sells === true, moved: value.moved === true, heading: String(value.heading ?? ''), about: String(value.about ?? ''),
  };
}
/** The part of a picture's description that names its first garment. It may go on to what else the model wears. */
export const describedPart = (alt: string) => alt.split(/,|\s(?:ve|ile|with|and|giyen|giymiş|kombinlenmiş)\s/i).find(part => shopKind(part))?.trim();
/** What a picture's description is about. */
export const describedKind = (alt: string) => shopKind(describedPart(alt) ?? '');

/** Turns the page's description into a product. Undefined when the page shows none, or turned the visitor away. */
export function readProduct(facts: PageFacts): Product | undefined {
  if (facts.refused || !facts.url) return undefined;
  const parsed = facts.data.flatMap(entry => { try { return [JSON.parse(entry)]; } catch { return []; } });
  const products = find(parsed, 'Product'), group = find(parsed, 'ProductGroup')[0];
  const path = (value: unknown) => { try { return new URL(text(value, 2000), facts.url).pathname; } catch { return ''; } };
  const here = new URL(facts.url).pathname, heading = text(facts.heading), same = (name: string) => { const a = low(name).trim(), b = low(heading).trim(); return !!a && !!b && (a.includes(b) || b.includes(a)); };
  const places = (entry: any) => [entry.url, entry['@id'], ...list(entry.offers).flatMap(offer => list((offer as any)?.url))].filter(Boolean).map(path);
  // After walking on inside the shop, only a description that names this page or its title still counts.
  const own = products.find(entry => places(entry).includes(here)) ?? (facts.moved ? products.find(entry => same(text(entry.name))) : products[0] ?? group);
  const fits = !facts.moved || same(text(facts.meta['og:title']).split(/\s[|–]\s/)[0]);
  const cover = fits ? picture(facts.meta['og:image:secure_url'] ?? facts.meta['og:image'] ?? facts.meta['twitter:image'], facts.url) : undefined;
  const words = decodeURIComponent(here).replace(/[-/]/g, ' ');
  // Without product data a page may be a list or the front page: its cover is then not a product. A title that names a garment, or an address like a product's, tells it apart.
  const single = /\d{5,}|\/p\/|-p-?\d/.test(here), looksOwn = !!shopKind(heading) && (single || !!shopKind(words)), outfit = / (look|kombin|outfit) /.test(low(`${heading} ${facts.title}`));
  if (!own && !cover && !looksOwn) return undefined;
  const title = text(own?.name) || text(own && group?.name) || (looksOwn ? heading : '') || (fits ? text(facts.meta['og:title']) : '').split(/\s[|–]\s/)[0] || heading || text(facts.title).split(/\s[|–]\s/)[0];
  // A brand the app knows is written as everywhere else in the app.
  const maker = (entry: any) => { const said = text(entry?.brand && typeof entry.brand === 'object' ? entry.brand.name : entry?.brand, 40); return BRANDS.find(brand => low(brand) === low(said)) ?? said; };
  const known = BRANDS.find(brand => low(facts.meta['og:site_name'] ?? '').includes(low(brand)) || low(new URL(facts.url).hostname.replace(/\./g, ' ')).includes(low(brand)));
  const kind = shopKind(title) ?? shopKind(heading) ?? shopKind(words) ?? (own || looksOwn || (single && !outfit) ? facts.alts?.map(describedKind).find(Boolean) : undefined);
  const images = [...list(own?.image).map(entry => picture(entry, facts.url)), cover, ...list(own && group?.image).map(entry => picture(entry, facts.url)), ...facts.pictures.map(entry => picture(entry, facts.url))]
    .filter((entry): entry is string => !!entry);
  const offers = (facts.offers ?? []).flatMap(offer => { const image = picture(offer.image, facts.url), name = text(offer.name, 120); return image && /^https:/.test(offer.link) ? [{ link: offer.link, image, ...(name ? { name: productName(name) } : {}) }] : []; });
  // A look: the page itself is no garment, but shows several with a page of their own.
  const look = !kind && offers.length > 1;
  if (!images.length && !look) return undefined;
  const about = facts.about ?? '', said = about.match(/(?:^|\n)\s*(?:renk|color|colour)\s*[:：]?\s*([^\n|]{2,30})/i)?.[1] ?? about.match(/(?:^|\n)\s*([\p{L} ]{3,30})\s*\|\s*\d{3,}\/\d{2,}/u)?.[1];
  const fabric = look ? undefined : fabricIn(`${title} ${text(own?.material)} ${facts.meta['product:material'] ?? ''}`, about, `${text(own?.description, 1500)} ${facts.meta['og:description'] ?? ''}`);
  const colours = [text(own?.color), fits ? facts.meta['product:color'] ?? '' : '', said ?? '', title, fits ? facts.title : ''], colour = colours.find(shopColour), shade = colour && shopShade(colour);
  return {
    name: title ? productName(title) : undefined, brand: maker(own) || maker(own && group) || (fits ? text(facts.meta['product:brand'], 40) : '') || known || undefined,
    colorName: colour && shopColour(colour), ...(shade ? { shade } : {}),
    category: kind?.category, subtype: kind?.subtype, ...(fabric ? { fabric } : {}), images: [...new Map(images.map(image => [pictureKey(image), image])).values()].slice(0, 14), ...(look ? { offers: offers.slice(0, 8) } : {}),
  };
}
/** The same picture in another size is the same picture. */
const pictureKey = (url: string) => {
  try { const { host, pathname, searchParams } = new URL(url); for (const key of ['w', 'h', 'width', 'height', 'imwidth', 'wid', 'hei', 'q', 'quality', 'ts', 'fmt', 'format']) searchParams.delete(key); return `${host}${pathname.replace(/\/mnresize\/-?\d+\/-?\d+/, '')}?${searchParams}`; } catch { return url; }
};
