import type { Coloring } from './colouring';
import { Health, isHealth } from './health';
import type { DayPlan } from './day-planner';
import { Wellness, isWellness } from './wellness';
export const CATEGORIES = ['Üstler', 'Altlar', 'Dış giyim', 'Ayakkabılar', 'Elbiseler', 'Çantalar', 'Aksesuarlar'] as const;
export const STYLES = ['Minimal', 'Sokak stili', 'Klasik', 'Sportif', 'Romantik'] as const;
export const OCCASIONS = ['Günlük', 'İş', 'Dışarıda', 'Davet', 'Spor'] as const;
export type Category = typeof CATEGORIES[number];
export type Style = typeof STYLES[number];
export type Occasion = typeof OCCASIONS[number];
export type Fit = 'Dar' | 'Düz' | 'Bol';
export type BrushStroke = { points: string; width: number; restore: boolean };
export type Garment = { id: string; name: string; category: Category; color: string; colorName: string; fit: Fit; styles: Style[]; occasions: Occasion[]; art?: string; image?: string; originalImage?: string; cutout?: boolean; studio?: boolean; /** The photo is a shop's own. */ shop?: boolean; similar?: boolean; worn?: boolean; /** Product pictures that were tried and not good enough, and the UTC day of the last try. */ studioTries?: number; studioTried?: string; demo?: boolean; brand?: string; subtype?: string; collection?: string; coverage?: string; secondImage?: string; secondOriginal?: string; secondCutout?: boolean; preferredAngle?: 'main' | 'second'; backdrop?: string; brush?: BrushStroke[]; /** In the laundry basket: not suggested until it is clean. */ laundry?: boolean; /** `wearCount` at the last wash. */ washedAt?: number; /** The day it was added, where the id does not tell. */ addedAt?: string; /** Not shown among the forgotten pieces before this day. */ restUntil?: string; lastWorn?: string; wearCount?: number; warmth?: 'Hafif' | 'Orta' | 'Sıcak'; seasons?: string[]; rainReady?: boolean; fabric?: string; /** Not owned yet: a piece the person is thinking of buying. */ wanted?: boolean };
export type Outfit = { id: string; itemIds: string[]; occasion: Occasion; title: string; reason: string; direction?: string; layout?: Record<string, { x: number; y: number; scale: number; angle: number }> };
export type Preferences = { styles: Style[]; exploration: boolean; fits: Fit[]; /** Looks the person picked by name, ids from DIRECTIONS in stylist.ts. */ directions?: string[] };
export type Profile = { name: string; age?: number; gender: string; brands: string[]; collections?: string[]; coverage?: string; occasions?: Occasion[]; /** Told at the welcome; once Dengem has a plan it lives there instead. */ body?: { height: number; kg: number }; /** Skin, hair and eyes, for the colours that suit the face. */ coloring?: Coloring };
export type Feedback = { id: string; styles: Style[]; liked: boolean; reason?: string };
export type AppData = { version: 1; items: Garment[]; /** Which edition of the sample wardrobe was added last. */ samples?: number; preferences: Preferences; saved: Outfit[]; rejected: string[]; onboarded: boolean; profile?: Profile; feedback?: Feedback[]; trips?: { id: string; name: string; outfits: Outfit[]; packed?: string[]; /** The dates of a trip and the weather its outfits were made for. */ days?: { date: string; outfitId: string; weather?: { low: number; high: number; rain: boolean; source: 'forecast' | 'climate' } }[] }[]; plans?: DayPlan[]; onlineAnalysis?: boolean; onlinePress?: boolean; reminderHour?: number; /** Time of the morning outfit call; empty when it is not wanted, missing until the person was asked. */ morning?: string; wellness?: Wellness; health?: Health; weatherCity?: string; /** The weather follows the phone; weatherCity is then the name of the place it is at. */ weatherHere?: boolean; design?: Style; /** Colour set picked by hand, an id from palettes.ts; without it the style brings its own. */ color?: string; worn?: { date: string; outfit: Outfit }; /** What was worn on each day, oldest first; written by markWorn only. */ wears?: { date: string; outfit: Outfit }[]; /** Tell on Sunday evenings that the week is ready to look back on. */ weeklyReport?: boolean };
export const COLORS = [{ name: 'Ekru', hex: '#E7DFD0' }, { name: 'Lacivert', hex: '#19243B' }, { name: 'Gri', hex: '#858585' }, { name: 'Siyah', hex: '#343432' }, { name: 'Mavi', hex: '#819BAD' }, { name: 'Kahve', hex: '#826652' }, { name: 'Yeşil', hex: '#7B8469' }, { name: 'Beyaz', hex: '#F4F2ED' }, { name: 'Pembe', hex: '#CEA5A1' }, { name: 'Bordo', hex: '#824B52' }, { name: 'Kırmızı', hex: '#B23A3A' }, { name: 'Turuncu', hex: '#C9763F' }, { name: 'Sarı', hex: '#D9B650' }, { name: 'Mor', hex: '#7A6391' }];
export const DEFAULT_PREFERENCES: Preferences = { styles: ['Minimal', 'Sokak stili'], fits: ['Düz', 'Bol'], exploration: true };
export const DEMO_ITEMS: Garment[] = [
  { id: 'demo-1', name: 'Beyaz tişört', category: 'Üstler', subtype: 'Tişört', color: '#F4F2ED', colorName: 'Beyaz', fit: 'Düz', styles: ['Minimal', 'Sokak stili', 'Sportif'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Hafif', art: 'tisort-beyaz', demo: true },
  { id: 'demo-2', name: 'Siyah tişört', category: 'Üstler', subtype: 'Tişört', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Minimal', 'Sokak stili', 'Sportif'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Hafif', art: 'tisort-siyah', demo: true },
  { id: 'demo-3', name: 'Beyaz gömlek', category: 'Üstler', subtype: 'Gömlek', color: '#F4F2ED', colorName: 'Beyaz', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', art: 'gomlek-beyaz', demo: true },
  { id: 'demo-4', name: 'Mavi jean', category: 'Altlar', subtype: 'Jean', color: '#819BAD', colorName: 'Mavi', fit: 'Düz', styles: ['Minimal', 'Sokak stili'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Orta', art: 'jean-mavi', demo: true },
  { id: 'demo-5', name: 'Siyah pantolon', category: 'Altlar', subtype: 'Pantolon', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', art: 'pantolon-siyah', demo: true },
  { id: 'demo-7', name: 'Beyaz sneaker', category: 'Ayakkabılar', subtype: 'Sneaker', color: '#F4F2ED', colorName: 'Beyaz', fit: 'Düz', styles: ['Minimal', 'Sokak stili', 'Sportif'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Orta', rainReady: false, art: 'sneaker-beyaz', demo: true },
  { id: 'demo-8', name: 'Siyah loafer', category: 'Ayakkabılar', subtype: 'Loafer', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', rainReady: false, art: 'loafer-siyah', demo: true },
  { id: 'demo-9', name: 'Lacivert blazer', category: 'Dış giyim', subtype: 'Blazer', color: '#19243B', colorName: 'Lacivert', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', rainReady: false, art: 'blazer-lacivert', demo: true },
  { id: 'demo-10', name: 'Gri triko', category: 'Üstler', subtype: 'Triko', color: '#858585', colorName: 'Gri', fit: 'Bol', styles: ['Minimal', 'Klasik', 'Romantik'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Sıcak', art: 'triko-gri', demo: true },
  { id: 'demo-11', name: 'Siyah deri ceket', category: 'Dış giyim', subtype: 'Deri ceket', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Sokak stili'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Sıcak', art: 'ceket-deri', demo: true },
  { id: 'demo-12', name: 'Mavi denim ceket', category: 'Dış giyim', subtype: 'Denim ceket', color: '#819BAD', colorName: 'Mavi', fit: 'Düz', styles: ['Sokak stili', 'Minimal'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Orta', rainReady: false, art: 'ceket-denim', demo: true },
  { id: 'demo-13', name: 'Siyah chelsea bot', category: 'Ayakkabılar', subtype: 'Chelsea bot', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Klasik', 'Sokak stili'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Sıcak', rainReady: true, art: 'chelsea-siyah', demo: true },
  { id: 'demo-14', name: 'Siyah klasik ayakkabı', category: 'Ayakkabılar', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Klasik'], occasions: ['İş', 'Dışarıda'], warmth: 'Orta', rainReady: false, art: 'klasik-siyah', demo: true },
  { id: 'demo-15', name: 'Siyah bez ayakkabı', category: 'Ayakkabılar', subtype: 'Sneaker', color: '#343432', colorName: 'Siyah', fit: 'Düz', styles: ['Sokak stili', 'Sportif'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Hafif', rainReady: false, art: 'bez-siyah', demo: true },
  { id: 'demo-16', name: 'Camel yün palto', category: 'Dış giyim', subtype: 'Palto', colorName: 'Kahve', fit: 'Düz', styles: ['Klasik', 'Romantik'], occasions: ['Günlük', 'İş', 'Dışarıda', 'Davet'], warmth: 'Sıcak', art: 'palto-camel', color: '#A78663', demo: true },
  { id: 'demo-17', name: 'Ekru örgü triko', category: 'Üstler', subtype: 'Triko', colorName: 'Ekru', fit: 'Bol', styles: ['Minimal', 'Klasik'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', art: 'triko-ekru', color: '#E7DFD0', demo: true },
  { id: 'demo-18', name: 'Vişne kırmızısı triko', category: 'Üstler', subtype: 'Triko', colorName: 'Kırmızı', fit: 'Bol', styles: ['Klasik', 'Romantik'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', art: 'triko-visne', color: '#8C1F2B', demo: true },
  { id: 'demo-19', name: 'Ekru balıkçı yaka triko', category: 'Üstler', subtype: 'Balıkçı yaka', colorName: 'Ekru', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Sıcak', art: 'balikci-ekru', color: '#E7DFD0', demo: true },
  { id: 'demo-20', name: 'Açık mavi gömlek', category: 'Üstler', subtype: 'Gömlek', colorName: 'Mavi', fit: 'Bol', styles: ['Minimal', 'Klasik'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Hafif', art: 'gomlek-mavi', color: '#819BAD', demo: true },
  { id: 'demo-21', name: 'Kahve pileli pantolon', category: 'Altlar', subtype: 'Pantolon', colorName: 'Kahve', fit: 'Bol', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda'], warmth: 'Orta', art: 'pantolon-kahve', color: '#826652', demo: true },
  { id: 'demo-22', name: 'Yıkanmış gri jean', category: 'Altlar', subtype: 'Jean', colorName: 'Gri', fit: 'Düz', styles: ['Sokak stili', 'Minimal'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Orta', art: 'jean-gri', color: '#858585', demo: true },
  { id: 'demo-23', name: 'Çikolata kahve blazer', category: 'Dış giyim', subtype: 'Blazer', colorName: 'Kahve', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda', 'Davet'], warmth: 'Orta', rainReady: false, art: 'blazer-kahve', color: '#5C4333', demo: true },
  { id: 'demo-24', name: 'Kahve kalın tabanlı loafer', category: 'Ayakkabılar', subtype: 'Loafer', colorName: 'Kahve', fit: 'Düz', styles: ['Klasik', 'Minimal'], occasions: ['Günlük', 'İş', 'Dışarıda', 'Davet'], warmth: 'Orta', rainReady: false, art: 'loafer-kahve', color: '#826652', demo: true },
  { id: 'demo-25', name: 'Gri çizgili retro sneaker', category: 'Ayakkabılar', subtype: 'Retro sneaker', colorName: 'Gri', fit: 'Düz', styles: ['Sokak stili', 'Minimal'], occasions: ['Günlük', 'Dışarıda'], warmth: 'Orta', rainReady: false, art: 'retro-gri', color: '#858585', demo: true },
];
/** Samples kept from before they had pictures become the new ones. Those had a second pair of black trousers, demo-6. */
export function refreshSamples(data: AppData): AppData {
  const old = (item: Garment) => item.demo && !item.art && !item.image;
  const has = (id: string) => data.items.some(item => item.id === id), later = DEMO_ITEMS.filter(sample => Number(sample.id.slice(5)) > 15);
  // A sample wardrobe that is still in use gets the pieces added to it since, once. What the person deleted stays deleted.
  const kept = data.items.filter(item => item.demo).length;
  if (!data.items.some(old)) return data.samples !== 2 && kept >= 7 && !later.some(sample => has(sample.id)) ? { ...data, samples: 2, items: [...data.items, ...later] } : data;
  const cleaned = data.items.some(item => item.id === 'demo-6' && old(item)) ? removeItem(data, 'demo-6') : data;
  const items = cleaned.items.map(item => old(item) ? { ...item, ...DEMO_ITEMS.find(sample => sample.id === item.id) } : item);
  return { ...cleaned, items: [...items, ...DEMO_ITEMS.filter(sample => !items.some(item => item.id === sample.id))] };
}
export const emptyData = (): AppData => ({ version: 1, items: [], preferences: { ...DEFAULT_PREFERENCES }, saved: [], rejected: [], onboarded: false });
export const outfitId = (ids: string[], occasion: Occasion) => `${occasion}:${[...ids].sort().join('|')}`;

export { recommend } from './stylist';
// Editing keeps every outfit the piece belongs to. Only a new category breaks them, because the
// outfit would no longer be a top, a bottom and shoes.
export function saveItem(data: AppData, item: Garment): AppData {
  const previous = data.items.find(entry => entry.id === item.id);
  const base = previous && previous.category !== item.category ? { ...removeItem(data, item.id), items: data.items } : data;
  return { ...base, onboarded: true, items: previous ? base.items.map(entry => entry.id === item.id ? item : entry) : [...base.items, item] };
}
export function removeItem(data: AppData, id: string): AppData {
  return { ...data, items: data.items.filter(item => item.id !== id), saved: data.saved.filter(outfit => !outfit.itemIds.includes(id)), rejected: [], plans: data.plans?.map(plan => plan.outfit?.itemIds.includes(id) ? { ...plan, outfit: undefined } : plan), trips: data.trips?.map(trip => ({ ...trip, outfits: trip.outfits.filter(outfit => !outfit.itemIds.includes(id)) })), worn: data.worn?.outfit.itemIds.includes(id) ? undefined : data.worn, wears: data.wears?.map(day => day.outfit.itemIds.includes(id) ? { ...day, outfit: { ...day.outfit, itemIds: day.outfit.itemIds.filter(other => other !== id) } } : day).filter(day => day.outfit.itemIds.length) };
}

export function styleAffinity(feedback: Feedback[] = []): Partial<Record<Style, number>> {
  const weights: Partial<Record<Style, number>> = {};
  // One outfit is one signal, regardless of how many style tags its pieces carry.
  // Rejections are weak evidence: the disliked part may be color or fit, not style.
  for (const vote of feedback) {
    if (!vote.liked && vote.reason && vote.reason !== 'Tarz') continue;
    const styles = [...new Set(vote.styles)];
    for (const style of styles) weights[style] = (weights[style] ?? 0) + (vote.liked ? 1 : -0.15) / styles.length;
  }
  for (const style of STYLES) weights[style] = Math.max(-3, Math.min(5, weights[style] ?? 0));
  return weights;
}
export function rateOutfit(data: AppData, outfit: Outfit, liked: boolean, reason?: string): AppData {
  const styles = [...new Set(data.items.filter(item => outfit.itemIds.includes(item.id)).flatMap(item => item.styles))];
  return { ...data,
    saved: [...(liked ? [outfit] : []), ...data.saved.filter(entry => entry.id !== outfit.id)],
    rejected: [...data.rejected.filter(id => id !== outfit.id), ...(!liked ? [outfit.id] : [])],
    feedback: [...(data.feedback ?? []).filter(vote => vote.id !== outfit.id), { id: outfit.id, styles, liked, reason }].slice(-200),
  };
}

// --- Stored record safety ---------------------------------------------------

export const SCHEMA_VERSION = 1;
export type Migrations = Record<number, (data: any) => any>;
// Add one step per released version, then raise SCHEMA_VERSION.
export const MIGRATIONS: Migrations = {};
export const UNREADABLE = 'Kayıtlı gardırop okunamadı.';
export const NEWER_VERSION_NOTICE = 'Gardırobun daha yeni bir Kombiqo sürümüyle kaydedilmiş. Kaydını silmedik: uygulamayı güncelleyip açtığında yerinde olacak.';

const FITS: Fit[] = ['Dar', 'Düz', 'Bol'];
const isGarment = (item: any) =>
  !!item && typeof item.id === 'string' && typeof item.name === 'string' && CATEGORIES.includes(item.category) &&
  typeof item.color === 'string' && typeof item.colorName === 'string' && FITS.includes(item.fit) &&
  Array.isArray(item.styles) && Array.isArray(item.occasions) &&
  (item.brush === undefined || (Array.isArray(item.brush) && item.brush.length <= 100 && item.brush.every((stroke: any) => typeof stroke.points === 'string' && stroke.points.length <= 18000 && /^[ML0-9. ,]+$/.test(stroke.points) && Number.isFinite(stroke.width) && stroke.width > 0 && stroke.width <= 100 && typeof stroke.restore === 'boolean'))) &&
  (item.secondImage === undefined || typeof item.secondImage === 'string') &&
  (item.warmth === undefined || ['Hafif', 'Orta', 'Sıcak'].includes(item.warmth)) &&
  (item.seasons === undefined || (Array.isArray(item.seasons) && item.seasons.every((s: any) => ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'].includes(s)))) &&
  (item.rainReady === undefined || typeof item.rainReady === 'boolean') &&
  (item.wanted === undefined || typeof item.wanted === 'boolean') &&
  (item.shop === undefined || typeof item.shop === 'boolean') &&
  (item.fabric === undefined || typeof item.fabric === 'string') &&
  (item.studioTries === undefined || Number.isInteger(item.studioTries)) && (item.studioTried === undefined || typeof item.studioTried === 'string') &&
  (item.laundry === undefined || typeof item.laundry === 'boolean') &&
  (item.washedAt === undefined || (Number.isInteger(item.washedAt) && item.washedAt >= 0)) &&
  [item.addedAt, item.restUntil].every(date => date === undefined || (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))) &&
  (item.lastWorn === undefined || (typeof item.lastWorn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.lastWorn))) &&
  (item.wearCount === undefined || (Number.isInteger(item.wearCount) && item.wearCount >= 0));
const isOutfit = (outfit: any) => !!outfit && typeof outfit.id === 'string' && Array.isArray(outfit.itemIds) && outfit.itemIds.every((id: any) => typeof id === 'string') &&
  (outfit.layout === undefined || (outfit.layout && typeof outfit.layout === 'object' && !Array.isArray(outfit.layout) && Object.values(outfit.layout).every((pose: any) => pose && ['x','y','scale','angle'].every(key => Number.isFinite(pose[key])))));
const isStoredData = (data: any, version: number) =>
  !!data && data.version === version && Array.isArray(data.items) && data.items.every(isGarment) &&
  Array.isArray(data.preferences?.styles) && Array.isArray(data.preferences?.fits) &&
  (data.preferences.directions === undefined || (Array.isArray(data.preferences.directions) && data.preferences.directions.every((id: any) => typeof id === 'string'))) &&
  Array.isArray(data.saved) && data.saved.every(isOutfit) &&
  Array.isArray(data.rejected) &&
  (data.trips === undefined || (Array.isArray(data.trips) && data.trips.every((trip: any) => typeof trip.id === 'string' && typeof trip.name === 'string' && (trip.days === undefined || (Array.isArray(trip.days) && trip.days.every((day: any) => typeof day?.date === 'string' && typeof day.outfitId === 'string'))) && (trip.packed === undefined || (Array.isArray(trip.packed) && trip.packed.every((id: any) => typeof id === 'string'))) && Array.isArray(trip.outfits) && trip.outfits.every((outfit: any) => Array.isArray(outfit.itemIds) && outfit.itemIds.every((id: any) => typeof id === 'string'))))) &&
  (data.plans === undefined || (Array.isArray(data.plans) && data.plans.every((p: any) => p && ['id','title','date','time','endTime','city','venue'].every(k => typeof p[k] === 'string') && OCCASIONS.includes(p.occasion) && typeof p.outdoors === 'boolean' && (!p.outfit || isOutfit(p.outfit)) && (!p.weather || (Number.isFinite(p.weather.temperature) && Number.isFinite(p.weather.wind) && typeof p.weather.rain === 'boolean' && ['manual','forecast'].includes(p.weather.source)))))) &&
  (data.onlineAnalysis === undefined || typeof data.onlineAnalysis === 'boolean') &&
  (data.onlinePress === undefined || typeof data.onlinePress === 'boolean') &&
  (data.weatherCity === undefined || (typeof data.weatherCity === 'string' && data.weatherCity.length <= 40)) &&
  (data.weatherHere === undefined || typeof data.weatherHere === 'boolean') &&
  (data.worn === undefined || (/^\d{4}-\d{2}-\d{2}$/.test(data.worn?.date) && isOutfit(data.worn.outfit))) &&
  (data.wears === undefined || (Array.isArray(data.wears) && data.wears.every((day: any) => /^\d{4}-\d{2}-\d{2}$/.test(day?.date) && isOutfit(day.outfit)))) &&
  (data.weeklyReport === undefined || typeof data.weeklyReport === 'boolean') &&
  (data.color === undefined || typeof data.color === 'string') &&
  (data.design === undefined || STYLES.includes(data.design)) &&
  (data.morning === undefined || (typeof data.morning === 'string' && /^(([01]\d|2[0-3]):[0-5]\d)?$/.test(data.morning))) &&
  (data.reminderHour === undefined || (Number.isInteger(data.reminderHour) && data.reminderHour >= 0 && data.reminderHour <= 23)) &&
  (data.wellness === undefined || isWellness(data.wellness)) &&
  (data.health === undefined || isHealth(data.health)) &&
  (data.profile?.body === undefined || [data.profile.body?.height, data.profile.body?.kg].every(value => Number.isFinite(value) && value > 0)) &&
  (data.profile?.collections === undefined || (Array.isArray(data.profile.collections) && data.profile.collections.every((value: any) => typeof value === 'string')));

export type StoredRead = { data: AppData; notice?: string; preserved?: string };

// Corrupt text throws, so the caller never overwrites a record we cannot understand.
// A record written by a newer version is handed back for safe keeping and the app opens empty.
export function readStored(raw: string | null, target: number = SCHEMA_VERSION, migrations: Migrations = MIGRATIONS): StoredRead {
  if (!raw) return { data: emptyData() };
  let parsed: any;
  try { parsed = JSON.parse(raw); } catch { throw new Error(UNREADABLE); }
  if (typeof parsed?.version !== 'number') throw new Error(UNREADABLE);
  if (parsed.version > target) return { data: emptyData(), notice: NEWER_VERSION_NOTICE, preserved: raw };
  let migrated = parsed;
  for (let version = parsed.version; version < target; version++) {
    const step = migrations[version];
    if (!step) throw new Error(UNREADABLE);
    migrated = step(migrated);
  }
  if (!isStoredData(migrated, target)) throw new Error(UNREADABLE);
  return { data: refreshSamples(migrated as AppData) };
}

// --- Backup file ------------------------------------------------------------

export const BACKUP_FORMAT = 'kombiqo-yedek';

export function createBackup(data: AppData, createdAt: Date = new Date()): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: SCHEMA_VERSION, createdAt: createdAt.toISOString(), data }, null, 2);
}

export function parseBackup(text: string): AppData {
  let parsed: any;
  try { parsed = JSON.parse(text.trim()); } catch { throw new Error('Yedek okunamadı. Metnin tamamını kopyaladığından emin ol.'); }
  if (parsed?.format !== BACKUP_FORMAT || !parsed.data) throw new Error('Bu metin bir Kombiqo yedeği değil.');
  const read = readStored(JSON.stringify(parsed.data));
  if (read.notice) throw new Error('Yedek daha yeni bir Kombiqo sürümüyle oluşturulmuş. Uygulamayı güncelleyip tekrar dene.');
  return read.data;
}

// The answer to "how do you usually dress?" designs the app and also counts as a liked style,
// without changing the list the user keeps.
export function tastes({ preferences, design }: AppData): Preferences {
  return design && !preferences.styles.includes(design) ? { ...preferences, styles: [design, ...preferences.styles] } : preferences;
}

// --- Input validation -------------------------------------------------------

export function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter(item => item !== value) : [...list, value];
}

export function validateAge(value: string): string {
  if (!value) return '';
  if (!/^\d{1,3}$/.test(value) || Number(value) < 1 || Number(value) > 120) return 'Yaşını 1–120 arasında yazabilir veya boş bırakabilirsin.';
  return '';
}
