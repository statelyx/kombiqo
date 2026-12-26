import { startTransition, useEffect, useMemo, useOptimistic, useRef, useState } from 'react';
import { ahead, attempt } from './ahead';

/**
 * The result of slow work without holding up the page: at once when it is known, else as soon as it is ready. Until then
 * `value` is the earlier result, or nothing the first time. `wait` works it out on the spot, for a page that cannot show anything without it.
 */
export function useAhead<T>(work: () => T, needs: readonly unknown[], wait = false): { value?: T; ready: boolean } {
  const tried = useMemo(() => wait ? { value: work() } : attempt(work), needs);
  const [made, setMade] = useState<{ of: object; value: T }>(), last = useRef<T>(undefined);
  const done = 'value' in tried ? tried : made?.of === tried ? made : undefined, value = done ? done.value : last.current;
  useEffect(() => {
    if ('value' in tried) return;
    let needed = true;
    void ahead(work, () => !needed).then(found => { if (needed && found) setMade({ of: tried, value: found.value }); }, () => {});
    return () => { needed = false; };
  }, [tried]);
  useEffect(() => { last.current = value; }, [value]);
  return { value, ready: !!done };
}

/** For the parts of a page: what was tapped lights up at once, and what it opens is built between frames while the earlier part stays usable. */
export function useSwitch<V>(value: V, onChange: (value: V) => void): [V, (value: V) => void] {
  const [shown, setShown] = useOptimistic(value);
  return [shown, next => startTransition(() => { setShown(next); onChange(next); })];
}
/** How many rows of a long page to build so far: those in view first, then one more at each turn. */
export function useGrowing(total: number, first = 2): number {
  const [count, setCount] = useState(first), more = count < total;
  useEffect(() => { if (!more) return; const timer = setTimeout(() => setCount(value => value + 1), 0); return () => clearTimeout(timer); }, [count, more]);
  return Math.min(count, total);
}
