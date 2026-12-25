import { AppData, Garment, Outfit, recommend } from './domain';

// The first seven matches take turns, one per day. The app and the widget share this
// order, so tapping the widget leads to the same outfit.
export function dailyOffset(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) % 7;
}

export type DailyOutfit = { date: Date; outfit: Outfit; items: Garment[] };
export function dailyOutfits(data: AppData, from: Date, days = 7): DailyOutfit[] {
  const ideas = recommend(data.items, data.preferences, data.profile?.occasions?.[0] ?? 'Günlük', data.saved, [...data.rejected, ...data.saved.map(entry => entry.id)], data.feedback, data.profile?.brands, { profile: data.profile });
  if (!ideas.length) return [];
  return Array.from({ length: days }, (_, day) => {
    // The first entry starts now; the others start at local midnight.
    const date = day ? new Date(from.getFullYear(), from.getMonth(), from.getDate() + day) : from;
    const outfit = ideas[dailyOffset(date) % ideas.length];
    return { date, outfit, items: outfit.itemIds.flatMap(id => data.items.find(item => item.id === id) ?? []) };
  });
}
