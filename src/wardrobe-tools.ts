import { AppData, Category, Garment, Outfit, Profile, outfitId } from './domain';
import { turkeyDate } from './turkey-date';

export const SUBTYPES: Record<Category, string[]> = {
  Üstler: ['Tişört', 'Polo', 'Bluz', 'Gömlek', 'Triko', 'Hırka', 'Sweatshirt', 'Kapüşonlu', 'Balıkçı yaka', 'Body', 'Atlet', 'Yelek', 'Tunik'],
  Altlar: ['Pantolon', 'Jean', 'Kargo pantolon', 'Etek', 'Şort', 'Tayt', 'Eşofman altı'],
  'Dış giyim': ['Palto', 'Kaban', 'Trençkot', 'Parka', 'Mont', 'Şişme mont', 'Blazer', 'Ceket', 'Deri ceket', 'Denim ceket', 'Süet ceket', 'Bomber', 'Kolej montu', 'Yağmurluk', 'Polar'],
  Ayakkabılar: ['Sneaker', 'Retro sneaker', 'Koşu ayakkabısı', 'Loafer', 'Klasik ayakkabı', 'Oxford', 'Bot', 'Chelsea bot', 'Postal', 'Trekking botu', 'Çizme', 'Topuklu', 'Babet', 'Sandalet'],
  Elbiseler: ['Elbise', 'Tulum'], Çantalar: ['Omuz çantası', 'Sırt çantası', 'El çantası'],
  Aksesuarlar: ['Kemer', 'Takı', 'Şal', 'Eşarp', 'Şapka', 'Gözlük'],
};
/** A photo that still has its background: a bed, a hand, a floor. It stays in the wardrobe but is not shown in outfits. */
export const isRaw = (item: Pick<Garment, 'image' | 'cutout' | 'studio'>) => !!item.image && !item.cutout && !item.studio;
// "Siyah deri ceket" saved as plain "Ceket" is still a leather jacket: the name can be more exact than the chosen type.
const EXACT: Partial<Record<Category, [RegExp, string][]>> = {
  'Dış giyim': [[/şişme|puf/, 'Şişme mont'], [/trençkot|pardösü/, 'Trençkot'], [/yağmurluk|rüzgarlık|rüzgârlık/, 'Yağmurluk'], [/polar/, 'Polar'], [/blazer/, 'Blazer'], [/palto/, 'Palto'], [/kaban|kaşe/, 'Kaban'], [/parka/, 'Parka'], [/kolej|varsity/, 'Kolej montu'], [/bomber/, 'Bomber'], [/süet/, 'Süet ceket'], [/deri/, 'Deri ceket'], [/denim|kot|jean/, 'Denim ceket'], [/mont/, 'Mont'], [/ceket/, 'Ceket']],
  Ayakkabılar: [[/chelsea/, 'Chelsea bot'], [/trekking|dağ botu/, 'Trekking botu'], [/postal/, 'Postal'], [/koşu/, 'Koşu ayakkabısı'], [/retro/, 'Retro sneaker'], [/oxford/, 'Oxford'], [/klasik|bağcıklı ayakkabı|derby/, 'Klasik ayakkabı']],
};
/** The product type to show and filter by. */
export function typeOf(item: Pick<Garment, 'name' | 'category' | 'subtype'>): string | undefined {
  const text = `${item.name} ${item.subtype ?? ''}`.toLocaleLowerCase('tr');
  return EXACT[item.category]?.find(([pattern]) => pattern.test(text))?.[1] ?? item.subtype;
}
/** The types that occur among these pieces of one category, in the order of SUBTYPES, for filter buttons. */
export const typesIn = (items: Garment[], category: Category) => { const found = new Set(items.filter(item => item.category === category).map(typeOf)); return SUBTYPES[category].filter(type => found.has(type)); };
export function available(item: Garment, profile?: Profile) {
  return !item.laundry && !isRaw(item) && !(profile?.coverage === 'Daha örtücü' && item.coverage === 'Açık') &&
    (!profile?.collections?.length || !item.collection || item.collection === 'Unisex' || profile.collections.includes(item.collection));
}
export function replacePiece(outfit: Outfit, oldId: string, replacement: Garment, items: Garment[], profile?: Profile): Outfit {
  const old = items.find(item => item.id === oldId);
  if (!old || old.category !== replacement.category || !available(replacement, profile) || !replacement.occasions.includes(outfit.occasion)) return outfit;
  const itemIds = outfit.itemIds.map(id => id === oldId ? replacement.id : id);
  return { ...outfit, layout: outfit.layout?.[oldId] ? { ...outfit.layout, [replacement.id]: outfit.layout[oldId] } : outfit.layout, id: outfitId(itemIds, outfit.occasion), itemIds, title: 'Senin dokunuşun', reason: 'Seçtiğin parçalarla düzenlendi.' };
}
const WEARS_KEPT = 60;
/** Every day with something worn, oldest first. The last day of an older version is part of it too. */
export function wearLog({ wears = [], worn }: Pick<AppData, 'wears' | 'worn'>): NonNullable<AppData['wears']> {
  return (worn && !wears.some(day => day.date === worn.date) ? [...wears, worn] : [...wears]).sort((a, b) => a.date.localeCompare(b.date));
}
/** Also takes a day that has passed: that leaves what is worn today, and a later last time, as they are. */
export function markWorn(data: AppData, outfit: Outfit, stamp = turkeyDate()): AppData {
  const log = wearLog(data), before = log.find(day => day.date === stamp)?.outfit.itemIds ?? [];
  return { ...data, worn: data.worn && data.worn.date > stamp ? data.worn : { date: stamp, outfit }, wears: [...log.filter(day => day.date !== stamp), { date: stamp, outfit }].sort((a, b) => a.date.localeCompare(b.date)).slice(-WEARS_KEPT),
    items: data.items.map(item => outfit.itemIds.includes(item.id) && item.lastWorn !== stamp && !before.includes(item.id) ? { ...item, ...(item.wanted ? { wanted: undefined } : {}), lastWorn: item.lastWorn && item.lastWorn > stamp ? item.lastWorn : stamp, wearCount: (item.wearCount ?? 0) + 1 } : item) };
}
export function forgotten(items: Garment[]) {
  return items.filter(item => !item.laundry).slice().sort((a, b) => (a.lastWorn ?? '').localeCompare(b.lastWorn ?? '') || (a.wearCount ?? 0) - (b.wearCount ?? 0)).slice(0, 4);
}
export function packOutfits(ideas: Outfit[], days: number): Outfit[] {
  const remaining = [...ideas], picked: Outfit[] = [], used = new Set<string>();
  const count = Math.max(1, Math.min(7, Math.floor(days) || 1));
  while (remaining.length && picked.length < count) {
    remaining.sort((a, b) => a.itemIds.filter(id => !used.has(id)).length - b.itemIds.filter(id => !used.has(id)).length);
    const next = remaining.shift()!; picked.push(next); next.itemIds.forEach(id => used.add(id));
  }
  return picked;
}
/** What goes in the wash after a day: the pieces worn on the body, not the coat, the shoes or the bag. */
export function sendToWash(data: AppData, outfit: Outfit): AppData {
  return { ...data, items: data.items.map(item => outfit.itemIds.includes(item.id) && ['Üstler', 'Altlar', 'Elbiseler'].includes(item.category) ? { ...item, laundry: true } : item) };
}
/** The piece that has waited longest since it was last worn, once that is three weeks or more. */
export function longUnworn(items: Garment[], today = turkeyDate()): { item: Garment; days: number } | undefined {
  const [oldest] = items.filter(item => item.lastWorn && !item.laundry).sort((a, b) => a.lastWorn!.localeCompare(b.lastWorn!));
  const days = oldest ? Math.round((Date.parse(today) - Date.parse(oldest.lastWorn!)) / 86400000) : 0;
  return days >= 21 ? { item: oldest, days } : undefined;
}
