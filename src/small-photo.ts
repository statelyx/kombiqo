/** Only the phone keeps small copies; a browser opens the picture itself without holding up the drawing. */
export async function smallPhoto(_image: string): Promise<string | undefined> { return undefined; }
export function forgetSmallPhotos(): void {}
