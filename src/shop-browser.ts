import type { PageFacts } from './product-link';
import { findLink } from './product-link';
import { isClosedShop, SHOPS } from './shops';

// The browser inside the app is for shops. It opens the known ones, searches them through Google, and looks at any other
// site first: only a page that sells something is shown. It is not a way to the whole web, which would change the app's
// age rating, and Amazon stays closed because its conditions forbid reading its pages for other apps.

const host = (url: string) => { try { return new URL(url).hostname.replace(/^(www\d?|m|shop)\./, ''); } catch { return ''; } };
const KNOWN = [...SHOPS.map(shop => host(shop.url)), 'oysho.com', 'zarahome.com', 'beymen.com', 'vakko.com', 'network.com.tr', 'ipekyol.com.tr', 'twist.com.tr', 'yargici.com', 'uniqlo.com', 'gap.com.tr', 'levis.com.tr', 'colins.com.tr', 'ltbjeans.com', 'penti.com', 'flo.com.tr', 'derimod.com.tr', 'skechers.com.tr', 'puma.com', 'newbalance.com.tr', 'n11.com', 'modanisa.com', 'morhipo.com', 'zalando.com', 'aboutyou.com', 'marksandspencer.com.tr', 'lacoste.com.tr', 'tommy.com', 'cos.com', 'stories.com', 'arket.com'];
const within = (name: string, site: string) => name === site || name.endsWith(`.${site}`);
const GOOGLE = /^(?:www\.)?google\.(?:com?\.)?[a-z]{2,3}$/;
// Signing in and paying lead through other sites. They are part of the shop and are never read.
const HELPERS = /(^|\.)(consent\.google\.com|accounts\.google\.com|appleid\.apple\.com|challenges\.cloudflare\.com)$/;
const NEVER = /porn|xxx|xvideo|xhamster|erotik|sexshop|bahis|casino|escort/i;
export const isKnownShop = (url: string) => { const name = host(url); return !!name && KNOWN.some(site => within(name, site)); };

// Google takes about 32 words, so the search covers the shops people here buy from most.
const SEARCHED = ['zara.com', 'trendyol.com', 'hm.com', 'boyner.com.tr', 'mavi.com', 'bershka.com', 'pullandbear.com', 'stradivarius.com', 'mango.com', 'lcw.com', 'koton.com', 'defacto.com.tr'];
const LIMIT = ` (${SEARCHED.map(site => `site:${site}`).join(' OR ')})`;
/** A Google search among the shops. */
export const searchFor = (words: string) => `https://www.google.com/search?${new URLSearchParams({ q: words.replace(/\(?\bsite:\S+(\s+OR\b)?\)?/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) + LIMIT, safe: 'active', hl: 'tr' })}`;
export const GOOGLE_HOME = 'https://www.google.com/?hl=tr&safe=active';

/** What the person typed: a link, the address or name of a shop, or words to search for. */
export function placeFor(typed: string): string | undefined {
  const text = typed.trim(), link = findLink(text);
  if (link) return link;
  if (!text) return undefined;
  const bare = text.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(bare) && findLink(`https://${bare}`)) return GOOGLE.test(bare) ? GOOGLE_HOME : `https://${bare}/`;
  const plain = (value: string) => value.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
  if (plain(text) === 'google') return GOOGLE_HOME;
  return SHOPS.find(shop => plain(shop.name) === plain(text))?.url ?? searchFor(text);
}

/** `open`: go on. `check`: load it, but show it only once it turns out to be a shop. `to`: go there instead. `closed`: stay here. */
export type Pass = 'open' | 'check' | 'closed' | { to: string };
export function passFor(url: string): Pass {
  let place: URL;
  try { place = new URL(url); } catch { return 'closed'; }
  if (place.protocol === 'about:') return 'open';
  if (place.protocol !== 'https:' || isClosedShop(url) || NEVER.test(place.hostname)) return 'closed';
  if (GOOGLE.test(place.hostname)) {
    if (place.pathname === '/' || place.pathname === '/webhp') return 'open';
    if (place.pathname === '/url') { const to = place.searchParams.get('q') ?? place.searchParams.get('url'); return to && /^https:/.test(to) ? { to } : 'closed'; }
    if (place.pathname !== '/search') return /^\/(sorry|recaptcha|setprefs)/.test(place.pathname) ? 'open' : 'closed';
    // A search typed into Google itself gets the same limits.
    const words = place.searchParams.get('q') ?? '';
    return words.includes(LIMIT.trim()) && place.searchParams.get('safe') === 'active' ? 'open' : { to: searchFor(words) };
  }
  return HELPERS.test(place.hostname) || isKnownShop(url) ? 'open' : 'check';
}
export const isGoogle = (url: string) => { try { return GOOGLE.test(new URL(url).hostname); } catch { return false; } };
/** Does the page sell something? Asked of sites the app does not know. */
export const sells = (facts: PageFacts) => !facts.refused && !NEVER.test(`${facts.url} ${facts.title} ${facts.meta.description ?? ''}`) && facts.meta.rating !== 'adult' && (facts.sells === true || facts.data.length > 0 || /^(og:)?product/.test(facts.meta['og:type'] ?? ''));
/** The address as people read it. */
export const shortAddress = (url: string) => isGoogle(url) ? 'google.com' : host(url);
