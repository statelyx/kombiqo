import type { Health } from './health';
// Browser preview: scheduled local notifications need a phone.
export const REMINDER_HOURS = [19, 20, 21, 22];
export const remindersAvailable = false;
export async function requestReminderPermission(): Promise<boolean> { return false; }
export async function syncReminder(_hour?: number): Promise<void> {}
export async function syncMorning(_time?: string, _name?: string): Promise<void> {}
export async function syncReport(_on: boolean): Promise<void> {}
export async function syncDoses(_health?: Health): Promise<string | undefined> { return undefined; }
export async function remindersAllowed(): Promise<boolean> { return false; }
export function onReminderOpened(_open: (what: 'outfit' | 'morning' | 'dose' | 'report') => void): () => void { return () => {}; }
export async function forgetReminders(): Promise<void> {}
