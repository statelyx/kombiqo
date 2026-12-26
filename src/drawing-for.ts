import type { Garment } from './domain';

export type Art = 'tisort' | 'cizgili' | 'gomlek' | 'triko' | 'blazer' | 'mont' | 'pantolon' | 'jean' | 'sort' | 'etek' | 'elbise' | 'sneaker' | 'loafer' | 'bot' | 'canta' | 'sal';
/** Pieces without a photo get the drawing closest to their type, or to what their name says. */
export function artFor(item: Pick<Garment, 'category' | 'subtype' | 'name'>): Art {
  const text = `${item.subtype ?? ''} ${item.name}`.toLocaleLowerCase('tr'), says = (...words: string[]) => words.some(word => text.includes(word));
  switch (item.category) {
    case 'Üstler': return says('çizgili') ? 'cizgili' : says('gömlek') ? 'gomlek' : says('triko', 'hırka', 'kazak', 'sweat', 'tunik') ? 'triko' : 'tisort';
    case 'Altlar': return says('etek') ? 'etek' : says('şort') ? 'sort' : says('jean', 'denim', 'kot') ? 'jean' : 'pantolon';
    case 'Dış giyim': return says('mont', 'kaban', 'palto', 'parka') ? 'mont' : 'blazer';
    case 'Elbiseler': return 'elbise';
    case 'Ayakkabılar': return says('bot', 'çizme') ? 'bot' : says('loafer', 'babet', 'topuklu', 'klasik') ? 'loafer' : 'sneaker';
    case 'Çantalar': return 'canta';
    default: return 'sal';
  }
}
