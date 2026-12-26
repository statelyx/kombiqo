import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Forecast } from './day-planner';
import { justLocated, lastHere, loadPlaces, locate, PlaceError, placeNamed } from './location';
import type { Place } from './cities';
import { fetchWeather, lastWeather } from './weather-client';

/** Why there is no weather: no connection or service, no permission, or the phone does not know where it is. */
export type WeatherProblem = 'net' | 'denied' | 'unknown';
type State = { forecast?: Forecast; problem?: WeatherProblem };
const MINUTE = 60000;

/**
 * The forecast of the chosen city, or of the place the phone is at. It is renewed when it runs out, when the
 * app comes back to the front, and after a failure, first quickly and then ever less often.
 */
export function useWeather(ready: boolean, city: string | undefined, here: boolean, onMoved: (name: string) => void) {
  const [state, setState] = useState<State>({}), run = useRef<(now?: boolean) => Promise<void>>(async () => {}), moved = useRef(onMoved);
  moved.current = onMoved;
  // The name of the phone's own place may change without the choice changing.
  const wanted = here ? undefined : city;
  useEffect(() => {
    let active = true, busy = false, failures = 0, due = 0;
    setState({});
    if (!ready || (!here && !wanted)) { run.current = async () => {}; return; }
    // The last forecast is there at once, so the outfit of the day does not change under the person's eyes a moment later.
    const show = async (place: Place) => { const last = await lastWeather(place); if (active && last) setState(now => now.forecast ? now : { forecast: last }); const forecast = await fetchWeather(place); if (active) setState({ forecast }); return forecast; };
    const load = async () => {
      if (busy || !active) return;
      busy = true;
      try {
        await loadPlaces();
        let place = here ? lastHere() : placeNamed(wanted), forecast: Forecast | undefined;
        if (here && !justLocated()) {
          // Yesterday evening's place is shown while the phone looks where it is now.
          const before = place && await show(place).catch(() => undefined);
          const found = await locate().catch(error => { if (!place || (error instanceof PlaceError && error.reason === 'denied')) throw error; return place; });
          if (place && found.lat === place.lat && found.lon === place.lon) forecast = before;
          place = found;
        }
        if (!active) return;
        if (!place) throw new PlaceError('unknown');
        if (here) moved.current(place.name);
        forecast ??= await show(place);
        failures = 0; due = Math.min(Date.parse(forecast.expiresAt), Date.now() + 30 * MINUTE);
      } catch (error) {
        const problem: WeatherProblem = error instanceof PlaceError ? error.reason : 'net';
        due = Date.now() + Math.min(10, ++failures) * MINUTE;
        // A forecast that still counts stays, unless the person took the permission away.
        if (active) setState(now => problem !== 'denied' && now.forecast && Date.parse(now.forecast.expiresAt) > Date.now() ? now : { problem });
      } finally { busy = false; }
    };
    run.current = load;
    void load();
    const listener = AppState.addEventListener('change', next => { if (next === 'active') void load(); });
    const timer = setInterval(() => { if (AppState.currentState !== 'background' && Date.now() >= due) void load(); }, MINUTE / 2);
    return () => { active = false; listener.remove(); clearInterval(timer); };
  }, [ready, wanted, here]);
  return { ...state, retry: useCallback(() => run.current(), []) };
}
