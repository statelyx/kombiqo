import type { Category } from './domain';

/** What to keep of a photo with a person in it. `object`: things that cannot be taken off a person. */
export type Part = 'auto' | 'upper' | 'lower' | 'all' | 'object';
export const partOf = (category: Category): Part => category === 'Altlar' ? 'lower' : category === 'Elbiseler' ? 'all' : category === 'Üstler' || category === 'Dış giyim' ? 'upper' : 'object';

/** Native errors arrive wrapped in type names and source locations. Keep the sentence written for people. */
export function plainMessage(error: unknown, fallback: string): string {
  const text = (error instanceof Error ? error.message : '').split(/→ Caused by:/).pop()!.replace(/\s*\(at [^)]*\)\s*$/, '').replace(/^\s*[\w.]*(?:Exception|Error):\s*/, '').trim();
  return text && !/^(The operation|Calling the|undefined)/.test(text) ? text : fallback;
}
