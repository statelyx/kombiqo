// Web preview: retain the resized data URI in browser storage.
export function persistPhoto(image?: string): string | undefined { return image; }
export function photoUri(image: string): string { return image; }
export function removePhoto(_image: string): void {}
export function keepPhoto(image: string): string | undefined { return image.startsWith('data:image/') ? image : undefined; }
export const PHOTO_PREFIX = 'kombiqo-photo:';
export function photoExists(_image: string): boolean { return false; }
export function removeAllPhotos(): void {}
