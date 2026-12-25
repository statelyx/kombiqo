import { CATEGORIES, COLORS, Garment } from './domain';

export type Count = { label: string; count: number; color?: string };
export type Stats = { total: number; worn: number; unworn: Garment[]; mostWorn: Garment[]; colors: Count[]; categories: Count[] };

// Sample pieces and pieces the person only wants to buy are not the person's wardrobe, so they never count.
export function wardrobeStats(items: Garment[]): Stats {
  const own = items.filter(item => !item.demo && !item.wanted);
  const wears = (item: Garment) => item.wearCount ?? 0;
  const tally = (labels: readonly string[], of: (item: Garment) => string) => labels.map(label => ({ label, count: own.filter(item => of(item) === label).length })).filter(entry => entry.count).sort((a, b) => b.count - a.count);
  const worn = own.filter(item => wears(item) > 0);
  return {
    total: own.length, worn: worn.length, unworn: own.filter(item => !wears(item)),
    mostWorn: worn.sort((a, b) => wears(b) - wears(a) || a.name.localeCompare(b.name, 'tr')).slice(0, 5),
    colors: tally([...new Set(own.map(item => item.colorName))], item => item.colorName).map(entry => ({ ...entry, color: COLORS.find(color => color.name === entry.label)?.hex })),
    categories: tally(CATEGORIES, item => item.category),
  };
}
