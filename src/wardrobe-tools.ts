import { AppData, Category, Garment, Outfit, Profile, outfitId } from './domain';
import { turkeyDate } from './turkey-date';

export const SUBTYPES: Record<Category, string[]> = {
  Üstler: ['Tişört', 'Polo', 'Bluz', 'Gömlek', 'Triko', 'Hırka', 'Sweatshirt', 'Kapüşonlu', 'Balıkçı yaka', 'Body', 'Atlet', 'Yelek', 'Tunik'],
  Altlar: ['Pantolon', 'Jean', 'Kargo pantolon', 'Etek', 'Şort', 'Tayt', 'Eşofman altı'],
  'Dış giyim': ['Ceket', 'Blazer', 'Deri ceket', 'Mont', 'Şişme mont', 'Kaban', 'Trençkot', 'Bomber', 'Yağmurluk'],
  Ayakkabılar: ['Sneaker', 'Topuklu', 'Babet', 'Loafer', 'Klasik ayakkabı', 'Bot', 'Postal', 'Çizme', 'Sandalet'],
  Elbiseler: ['Elbise', 'Tulum'], Çantalar: ['Omuz çantası', 'Sırt çantası', 'El çantası'],
  Aksesuarlar: ['Kemer', 'Takı', 'Şal', 'Eşarp', 'Şapka', 'Gözlük'],
};
/** A photo that still has its background: a bed, a hand, a floor. It stays in the wardrobe but is not shown in outfits. */
export const isRaw = (item: Pick<Garment, 'image' | 'cutout' | 'studio'>) => !!item.image && !item.cutout && !item.studio;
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
export function markWorn(data: AppData, outfit: Outfit, stamp = turkeyDate()): AppData {
  return { ...data, worn: { date: stamp, outfit }, items: data.items.map(item => outfit.itemIds.includes(item.id) && item.lastWorn !== stamp ? { ...item, ...(item.wanted ? { wanted: undefined } : {}), lastWorn: stamp, wearCount: (item.wearCount ?? 0) + 1 } : item) };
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
