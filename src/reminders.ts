// Browser preview: scheduled local notifications need a phone.
export const REMINDER_HOURS = [19, 20, 21, 22];
export const remindersAvailable = false;
export async function requestReminderPermission(): Promise<boolean> { return false; }
export async function syncReminder(_hour?: number): Promise<void> {}
export function onReminderOpened(_open: () => void): () => void { return () => {}; }
