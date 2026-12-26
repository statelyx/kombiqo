// Choosing outfits takes the phone longer than a frame. This keeps every result, and lets the work be done in
// small portions between frames, so that no tap, swipe or page change ever waits for it.

type Steps<T> = Generator<undefined, T>;
/** Thrown inside `attempt` in place of a result that is not known yet. */
class Missing { constructor(readonly key: string, readonly work: () => Steps<unknown>) {} }

const KEEP = 160, SLICE = 5;
const known = new Map<string, unknown>(), running = new Map<string, Steps<unknown>>();
let asking = false;

function step(key: string, work: () => Steps<unknown>): boolean {
  let steps = running.get(key);
  if (!steps) running.set(key, steps = work());
  try {
    const { done, value } = steps.next();
    if (!done) return false;
    known.set(key, value);
    if (known.size > KEEP) known.delete(known.keys().next().value!);
  } catch (error) { running.delete(key); throw error; }
  running.delete(key);
  return true;
}
/** The result for `key`, worked out at once when nobody asked for it before. `key` must name everything `work` looks at. */
export function remembered<T>(key: string, work: () => Steps<T>): T {
  if (!known.has(key)) {
    if (asking) throw new Missing(key, work);
    while (!step(key, work));
  }
  const value = known.get(key) as T;
  // What was asked for last is forgotten last.
  known.delete(key); known.set(key, value);
  return value;
}
export type Attempt<T> = { value: T } | { missing: Missing };
/** Runs `work` if everything slow in it is already known. */
export function attempt<T>(work: () => T): Attempt<T> {
  const before = asking;
  asking = true;
  try { return { value: work() }; }
  catch (error) { if (error instanceof Missing) return { missing: error }; throw error; }
  finally { asking = before; }
}
const breath = () => new Promise<void>(done => setTimeout(done, 0));
/** Runs `work` in portions of a few milliseconds. Gives nothing back once `stopped` says it is no longer needed. */
export async function ahead<T>(work: () => T, stopped: () => boolean = () => false, rest: () => Promise<void> = breath): Promise<{ value: T } | undefined> {
  for (;;) {
    if (stopped()) return;
    const tried = attempt(work);
    if ('value' in tried) return tried;
    const { key, work: slow } = tried.missing;
    while (!known.has(key)) {
      const until = performance.now() + SLICE;
      while (!step(key, slow) && performance.now() < until);
      await rest();
      if (stopped()) return;
    }
  }
}

const texts = new WeakMap<object, string>();
/** The contents of something that is never changed in place, written out once. */
export function textOf(value: object | undefined): string {
  if (!value) return '';
  let text = texts.get(value);
  if (text === undefined) texts.set(value, text = JSON.stringify(value));
  return text;
}
