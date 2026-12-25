import type { Goal } from './wellness';

// Short workouts placed in the hours a person is free. Energy comes from MET values of the 2024 Adult Compendium
// of Physical Activities (codes beside each entry); a session shows the range between a relaxed and a brisk
// version of itself. Only what is burned ON TOP of resting is counted, because resting energy is already part of
// the daily need: (MET - 1) x kg x hours.
export const PLACES = ['Evde', 'Dışarıda', 'Spor salonunda'] as const;
export const MINUTES = [10, 20, 30, 45] as const;
export type Place = typeof PLACES[number];
export type Minutes = typeof MINUTES[number];
/** Days are 0 (Monday) to 6. `workTime` is when to train on a working day, `offTime` on a free one. */
export type Routine = { workDays: number[]; from: string; to: string; trainDays: number[]; workTime: string; offTime: string; minutes: Minutes; place: Place };
export type Move = { name: string; amount: string; tip?: string };
export type Session = { title: string; time: string; minutes: Minutes; met: [low: number, high: number]; moves: Move[] };
export type Range = [low: number, high: number];

const DAY = 1440;
export const isTime = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const mins = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = (value: number) => { const at = ((value % DAY) + DAY) % DAY; return `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`; };
const quarter = (value: number) => Math.floor(value / 15) * 15;
const length = (from: string, to: string) => (mins(to) - mins(from) + DAY) % DAY || DAY;
const atWork = (time: string, minutes: number, from: string, to: string) => { const start = (mins(time) - mins(from) + DAY) % DAY; return start < length(from, to) || start + minutes > DAY; };
const lunch = (time: string, minutes: number) => minutes <= 20 && mins(time) >= 690 && mins(time) + minutes <= 840;

/** Free moments around the working hours. */
export function freeTimes({ from, to, minutes }: Pick<Routine, 'from' | 'to' | 'minutes'>): { label: string; time: string }[] {
  const before = mins(from) - minutes - 60, after = mins(to) + 45, overnight = mins(to) <= mins(from);
  return [
    ...(before >= 330 ? [{ label: 'İşten önce', time: clock(quarter(before)) }] : []),
    ...(!overnight && mins(from) <= 690 && mins(to) >= 840 && minutes <= 20 ? [{ label: 'Öğle arası', time: '12:30' }] : []),
    ...(after + minutes <= 1380 ? [{ label: 'İşten sonra', time: clock(Math.ceil(after / 15) * 15) }] : []),
  ];
}
export function validateRoutine(r: Routine): string {
  if (![r.from, r.to, r.workTime, r.offTime].every(isTime)) return 'Saatleri seç.';
  if (!r.trainDays.length) return 'Antrenman için en az bir gün seç.';
  if (r.trainDays.length > 6) return 'Haftada en az bir günü dinlenmeye ayır.';
  if (r.trainDays.some(day => r.workDays.includes(day)) && atWork(r.workTime, r.minutes, r.from, r.to) && !lunch(r.workTime, r.minutes)) return 'Seçtiğin antrenman saati iş saatine denk geliyor.';
  return '';
}

type Kind = 'kuvvet' | 'üst' | 'alt' | 'kardiyo';
// About one minute per move: 40 seconds of work, 20 seconds of rest.
const LAYOUT: Record<Minutes, { warm: number; count: number; rounds: number; cool: number }> = { 10: { warm: 2, count: 4, rounds: 2, cool: 0 }, 20: { warm: 3, count: 5, rounds: 3, cool: 2 }, 30: { warm: 4, count: 6, rounds: 4, cool: 2 }, 45: { warm: 5, count: 7, rounds: 5, cool: 5 } };
type Exercise = [name: string, tip: string];
const HOME: Record<'kuvvet' | 'üst' | 'alt', Exercise[]> = {
  kuvvet: [['Çömelme', 'Zorlanırsan sandalyeye otur kalk'], ['Şınav', 'Duvarda veya dizlerin üstünde de olur'], ['Kalça köprüsü', 'Yukarıda bir saniye bekle'], ['Plank', 'Zorlanırsan dizlerini yere koy'], ['Geri hamle', 'Dengen için duvara tutun'], ['Sırt çantasıyla kürek çekişi', 'Çantaya birkaç kitap koy'], ['Yan plank', 'Yarısında taraf değiştir']],
  'üst': [['Şınav', 'Duvarda veya dizlerin üstünde de olur'], ['Sırt çantasıyla kürek çekişi', 'Çantaya birkaç kitap koy'], ['Omuz presi', 'İki su şişesi yeter'], ['Plank', 'Zorlanırsan dizlerini yere koy'], ['Dar şınav', 'Ellerini tezgâha koyabilirsin'], ['Biceps bükme', 'Çanta veya su şişesiyle'], ['Yüzüstü sırt kaldırma', 'Boynunu yerle aynı çizgide tut']],
  alt: [['Çömelme', 'Zorlanırsan sandalyeye otur kalk'], ['Geri hamle', 'Dengen için duvara tutun'], ['Kalça köprüsü', 'Yukarıda bir saniye bekle'], ['Baldır yükseltme', 'Yavaş in'], ['Yana hamle', 'Dizin ayak ucunla aynı yöne baksın'], ['Duvarda oturma', 'Sırtın duvara yaslı kalsın'], ['Ölü böcek', 'Belin yerden kalkmasın']],
};
const GYM: typeof HOME = {
  kuvvet: [['Bacak presi', 'Dizlerini kilitleme'], ['Göğüs presi', 'Son iki tekrar zorlasın'], ['Lat çekişi', 'Barı göğsüne doğru çek'], ['Oturarak kürek', 'Omuzlarını geriye al'], ['Omuz presi', 'Belini çukurlaştırma'], ['Bacak bükme', 'Yavaş bırak'], ['Plank', 'Zorlanırsan dizlerini yere koy']],
  'üst': [['Göğüs presi', 'Son iki tekrar zorlasın'], ['Lat çekişi', 'Barı göğsüne doğru çek'], ['Omuz presi', 'Belini çukurlaştırma'], ['Oturarak kürek', 'Omuzlarını geriye al'], ['Biceps bükme', 'Dirseklerin sabit kalsın'], ['Triceps itişi', 'Dirseklerin sabit kalsın'], ['Plank', 'Zorlanırsan dizlerini yere koy']],
  alt: [['Bacak presi', 'Dizlerini kilitleme'], ['Bacak bükme', 'Yavaş bırak'], ['Dambılla çömelme', 'Topukların yerde kalsın'], ['Kalça köprüsü', 'Yukarıda bir saniye bekle'], ['Baldır yükseltme', 'Yavaş in'], ['Bacak açma', 'Kontrollü hareket et'], ['Ölü böcek', 'Belin yerden kalkmasın']],
};
const NAME: Record<Kind, string> = { kuvvet: 'Tüm vücut kuvvet', 'üst': 'Üst vücut kuvvet', alt: 'Alt vücut kuvvet', kardiyo: 'Kardiyo' };

function session(kind: Kind, { minutes, place }: Routine, time: string): Session {
  const { warm, count, rounds, cool } = LAYOUT[minutes], main = minutes - warm - cool;
  const start: Move = { name: 'Isınma', amount: `${warm} dk`, tip: kind === 'kardiyo' && place !== 'Evde' ? 'Yavaş tempoda başla' : 'Yerinde yürü, omuz ve kalçanı çevir' }, end: Move[] = cool ? [{ name: 'Esneme', amount: `${cool} dk`, tip: 'Nefesini tutmadan' }] : [];
  if (kind === 'kardiyo') {
    if (place === 'Dışarıda') return { title: `Tempolu yürüyüş · ${minutes} dk`, time, minutes, met: [3.8, 4.8] /* 17190, 17200 */, moves: [start, { name: 'Tempolu yürüyüş', amount: `${main} dk`, tip: 'Konuşabildiğin ama şarkı söyleyemediğin tempo' }, ...end] };
    if (place === 'Spor salonunda') return { title: `Bantta yürüyüş veya eliptik · ${minutes} dk`, time, minutes, met: [3.8, 5] /* 17190, 02048 */, moves: [start, { name: 'Koşu bandında tempolu yürüyüş veya eliptik', amount: `${main} dk`, tip: 'Konuşabildiğin ama şarkı söyleyemediğin tempo' }, ...end] };
    const list: Exercise[] = [['Diz çekerek yerinde yürüyüş', 'Kollarını da kullan'], ['Yana adım ve kol açma', 'Zıplamadan'], ['Çömelip uzanma', 'Rahat ettiğin kadar çömel'], ['Yumruk atarak adım', 'Karnını sıkı tut']];
    const turns = main / list.length;
    return { title: `Evde kardiyo · ${minutes} dk`, time, minutes, met: [3.8, 5] /* 02022, 02035 */, moves: [start, ...list.map(([name, tip]) => ({ name, amount: `toplam ${String(Math.round(turns * 10) / 10).replace('.', ',')} dk`, tip })), ...end] };
  }
  const gym = place === 'Spor salonunda';
  return { title: `${NAME[kind]} · ${minutes} dk`, time, minutes, met: gym ? [3.5, 5] /* 02054, 02035 */ : [3, 5] /* 02056, 02035 */,
    moves: [start, ...(gym ? GYM : HOME)[kind].slice(0, count).map(([name, tip]) => ({ name, amount: `${rounds} tur × 40 sn`, tip })), ...end] };
}

/** The week, Monday first. A day without a workout is undefined. */
export function weekSessions(goal: Goal, r: Routine): (Session | undefined)[] {
  const days = [...r.trainDays].sort((a, b) => a - b);
  const cycle: Kind[] = goal === 'kas' ? days.length < 3 ? ['kuvvet'] : ['üst', 'alt', 'üst', 'alt', 'kardiyo', 'kuvvet'] : goal === 'koru' ? ['kardiyo', 'kuvvet'] : ['kuvvet', 'kardiyo'];
  return Array.from({ length: 7 }, (_, day) => { const at = days.indexOf(day); return at < 0 ? undefined : session(cycle[at % cycle.length], r, r.workDays.includes(day) ? r.workTime : r.offTime); });
}
export const burned = ({ met, minutes }: Pick<Session, 'met' | 'minutes'>, kg: number): Range => met.map(value => (value - 1) * kg * minutes / 60) as Range;
export const sumRanges = (list: Range[]): Range => list.reduce<Range>(([a, b], [c, d]) => [a + c, b + d], [0, 0]);

const isDays = (value: any) => Array.isArray(value) && value.every(day => Number.isInteger(day) && day >= 0 && day <= 6);
export const isRoutine = (r: any): r is Routine => !!r && typeof r === 'object' && isDays(r.workDays) && isDays(r.trainDays) && [r.from, r.to, r.workTime, r.offTime].every(isTime) && MINUTES.includes(r.minutes) && PLACES.includes(r.place);
