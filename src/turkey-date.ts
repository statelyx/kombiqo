/** Today in Turkey, as YYYY-MM-DD. */
export function turkeyDate(date = new Date()) { return new Date(date.getTime() + 10800000).toISOString().slice(0, 10); }
