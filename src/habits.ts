import { Occasion, Style } from './domain';

/** Where and in which style a kind of garment is usually worn: a starting point the person can change. */
const KNOWN: Record<string, [Style[], Occasion[]]> = {
  Tişört: [['Minimal', 'Sokak stili', 'Sportif'], ['Günlük', 'Dışarıda']], Polo: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']], Bluz: [['Romantik', 'Klasik'], ['Günlük', 'İş', 'Dışarıda']], Gömlek: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']],
  Triko: [['Minimal', 'Klasik'], ['Günlük', 'İş', 'Dışarıda']], Hırka: [['Minimal', 'Klasik'], ['Günlük', 'İş', 'Dışarıda']], 'Balıkçı yaka': [['Minimal', 'Klasik'], ['Günlük', 'İş', 'Dışarıda']], Sweatshirt: [['Sokak stili', 'Sportif'], ['Günlük', 'Spor']], Kapüşonlu: [['Sokak stili', 'Sportif'], ['Günlük', 'Spor']], Atlet: [['Sportif', 'Minimal'], ['Günlük', 'Spor']],
  Pantolon: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']], Jean: [['Minimal', 'Sokak stili'], ['Günlük', 'Dışarıda']], 'Kargo pantolon': [['Sokak stili'], ['Günlük', 'Dışarıda']], Etek: [['Romantik', 'Klasik'], ['Günlük', 'İş', 'Dışarıda']], Şort: [['Sportif', 'Minimal'], ['Günlük', 'Spor']], Tayt: [['Sportif'], ['Spor', 'Günlük']], 'Eşofman altı': [['Sportif', 'Sokak stili'], ['Spor', 'Günlük']],
  Palto: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']], Blazer: [['Klasik', 'Minimal'], ['İş', 'Dışarıda']], Ceket: [['Minimal', 'Sokak stili'], ['Günlük', 'Dışarıda']], 'Deri ceket': [['Sokak stili'], ['Günlük', 'Dışarıda']], Bomber: [['Sokak stili'], ['Günlük', 'Dışarıda']], Kaban: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']], Trençkot: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']],
  Sneaker: [['Minimal', 'Sokak stili', 'Sportif'], ['Günlük', 'Dışarıda']], Loafer: [['Klasik', 'Minimal'], ['Günlük', 'İş', 'Dışarıda']], 'Klasik ayakkabı': [['Klasik'], ['İş', 'Dışarıda', 'Davet']], Topuklu: [['Klasik', 'Romantik'], ['İş', 'Dışarıda', 'Davet']], Babet: [['Romantik', 'Klasik'], ['Günlük', 'İş', 'Dışarıda']], Bot: [['Klasik', 'Sokak stili'], ['Günlük', 'Dışarıda']], Postal: [['Sokak stili'], ['Günlük', 'Dışarıda']],
  Elbise: [['Romantik', 'Klasik'], ['Günlük', 'Dışarıda']],
};
export function habits(subtype?: string): { styles: Style[]; occasions: Occasion[] } {
  const [styles, occasions] = KNOWN[subtype ?? ''] ?? [['Minimal'], ['Günlük', 'Dışarıda']];
  return { styles: [...styles], occasions: [...occasions] };
}
