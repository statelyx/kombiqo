import { Category } from './domain';
export const cutoutAvailable = false;
export const pressAvailable = false;
export const cutoutHint = 'Çevrimdışı temizleme iOS 17 ve üzerindeki Kombiqo iPhone uygulamasında kullanılabilir.';
export async function removeBackground(_image: string, _pair = false): Promise<string> {
  throw new Error(cutoutHint);
}
export async function pressGarment(_cutout: string, _category: Category): Promise<string> {
  throw new Error(cutoutHint);
}
