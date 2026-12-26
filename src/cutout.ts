import type { OutfitPiece, Part } from './cutout-domain';
import { Category } from './domain';
import type { Similar } from './press-domain';
export const cutoutAvailable = false;
export const pressAvailable = false;
export const cutoutHint = 'Çevrimdışı temizleme iOS 17 ve üzerindeki Kombiqo iPhone uygulamasında kullanılabilir.';
export async function removeBackground(_image: string, _pair = false, _part?: Part): Promise<string> {
  throw new Error(cutoutHint);
}
export async function readOutfit(_image: string): Promise<OutfitPiece[]> { return []; }
export async function productPicture(_image: string, _category: Category, _fromShop = false): Promise<string | undefined> { return undefined; }
export async function pressGarment(_cutout: string, _category: Category, _worn = false, _similar?: Similar): Promise<string> {
  throw new Error(cutoutHint);
}
