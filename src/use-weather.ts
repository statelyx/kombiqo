import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Forecast } from './day-planner';
import { justLocated, lastHere, loadPlaces, locate, PlaceError, placeNamed } from './location';
import type { Place } from './cities';
import { fetchWeather, lastWeather, onWeather } from './weather-client';

/** Why there is no newer weather: no connection or service, no permission, or the phone does not know where it is. */
export type WeatherProblem = 'net' | 'denied' | 'unknown';
type State = { of?: object; place?: Place; problem?: WeatherProblem };
const MINUTE = 60000;

/**
 * The forecast of the chosen city, or of the place the phone is at. The last one this phone fetched is there from the first
 * picture on, with or without a connection. Behind it, it is renewed when it runs out, when the app comes back to the front, and after a failure.
 */
export function useWeather(ready: boolean, city: string | undefined, here: boolean, onMoved: (name: string) => void): { forecast?: Forecast; problem?: WeatherProblem; retry: () => void } {
  const [state, setState] = useState<State>({}), [, look] = useReducer((n: number) => n + 1, 0), run = useRef<() => Promise<void>>(async () => {}), moved = useRef(onMoved);
  moved.current = onMoved;
  // The name of the phone's own place may change without the choice changing.
  const wanted = here ? undefined : city, choice = useMemo(() => ({}), [ready, wanted, here]), now = state.of === choice ? state : undefined;
  const place = now?.place ?? (ready ? here ? lastHere() : placeNamed(wanted) : undefined);
  useEffect(() => onWeather(look), []);
  useEffect(() => {
    let active = true, busy = false, failures = 0, due = 0;
    if (!ready || (!here && !wanted)) { run.current = async () => {}; return; }
    const load = async () => {
      if (busy || !active) return;
      busy = true;
      try {
        await loadPlaces();
        let at = here ? lastHere() : placeNamed(wanted);
        const covered = !!at && !!lastWeather(at);
        if (here && !justLocated()) {
          // The weather of the last place is renewed while the phone looks where it is now.
          if (at) void fetchWeather(at).catch(() => {});
          at = await locate().catch(error => { if (!at || (error instanceof PlaceError && error.reason === 'denied')) throw error; return at; });
        }
        if (!active) return;
        if (!at) throw new PlaceError('unknown');
        const found = at, arrive = () => { if (!active) return; setState({ of: choice, place: found }); if (here) moved.current(found.name); };
        // A new place takes over together with its weather, never one without the other.
        if (!covered || lastWeather(found)) arrive();
        const forecast = await fetchWeather(found);
        arrive();
        failures = 0; due = Math.min(Math.max(Date.parse(forecast.expiresAt), Date.now() + MINUTE), Date.now() + 30 * MINUTE);
      } catch (error) {
        const problem: WeatherProblem = error instanceof PlaceError ? error.reason : 'net';
        due = Date.now() + Math.min(5, ++failures) * MINUTE;
        if (active) setState(before => ({ of: choice, place: before.of === choice ? before.place : undefined, problem }));
      } finally { busy = false; }
    };
    run.current = load;
    void load();
    const listener = AppState.addEventListener('change', next => { if (next === 'active') void load(); });
    const timer = setInterval(() => { if (AppState.currentState !== 'background' && Date.now() >= due) void load(); }, MINUTE / 2);
    return () => { active = false; listener.remove(); clearInterval(timer); };
  }, [choice]);
  // Without the permission the phone's place says nothing any more.
  return { forecast: place && now?.problem !== 'denied' ? lastWeather(place) : undefined, problem: now?.problem, retry: useCallback(() => { void run.current(); }, []) };
}

/** The forecast of any place: the last one at once, a newer one as soon as it is there. */
export function useForecast(place?: Place): Forecast | undefined {
  const [, look] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onWeather(look), []);
  useEffect(() => { if (place) void fetchWeather(place).catch(() => {}); }, [place?.lat, place?.lon]);
  return place && lastWeather(place);
}

const far = (a: Forecast, b: Forecast) => Math.abs((a.lat ?? 0) - (b.lat ?? 0)) + Math.abs((a.lon ?? 0) - (b.lon ?? 0)) > 1;
/**
 * Newer weather is shown at once, but the outfits stay as they were chosen while the person looks at them. They follow the
 * newest forecast when the app is in the background, on a new day, and in a place far away.
 */
export function useSteady(forecast: Forecast | undefined, date: string): Forecast | undefined {
  const chosen = useRef<{ date: string; forecast: Forecast; at: number }>(undefined), [, look] = useReducer((n: number) => n + 1, 0), last = chosen.current;
  if (forecast && (!last || last.date !== date || far(last.forecast, forecast) || (last.forecast !== forecast && AppState.currentState === 'background'))) chosen.current = { date, forecast, at: Date.now() };
  useEffect(() => { const listener = AppState.addEventListener('change', next => { if (next === 'background') look(); }); return () => listener.remove(); }, []);
  const chosenWith = chosen.current;
  return useMemo(() => forecast && { ...forecast, chosenWith }, [forecast, chosenWith]);
}
