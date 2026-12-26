let moved = 0;
/** Told by the wardrobe while it moves. */
export const stirred = () => { moved = Date.now(); };
/** Waits until nobody has moved the wardrobe for a moment, so work in the background never holds up a swipe. */
export async function atRest(quiet = 900): Promise<void> {
  for (let left = quiet - (Date.now() - moved); left > 0; left = quiet - (Date.now() - moved)) await new Promise(done => setTimeout(done, left));
}
