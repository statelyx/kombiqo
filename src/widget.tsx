// This file must stay .tsx like widget.ios.tsx: with .ts, the bundler would pick it on iPhone too.
import type { AppData } from './domain';
import type { Forecast } from './day-planner';
// Home and lock screen widgets are available on iPhone only.
export const widgetsAvailable = false;
export async function syncWidget(_data: AppData, _forecast?: Forecast): Promise<void> {}
