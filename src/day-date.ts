export function prettyDate(value: string) {
  const date = new Date(`${value}T12:00:00+03:00`);
  return Number.isFinite(+date) ? date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }) : value;
}
export const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
