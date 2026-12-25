import type { OutfitPiece, Part } from './cutout-domain';
import { Category } from './domain';
export const cutoutAvailable = false;
export const pressAvailable = false;
export const cutoutHint = 'Çevrimdışı temizleme iOS 17 ve üzerindeki Kombiqo iPhone uygulamasında kullanılabilir.';
export async function removeBackground(_image: string, _pair = false, _part?: Part): Promise<string> {
  throw new Error(cutoutHint);
}
export async function readOutfit(_image: string): Promise<OutfitPiece[]> { return []; }
export async function pressGarment(_cutout: string, _category: Category, _worn = false): Promise<string> {
  throw new Error(cutoutHint);
}
