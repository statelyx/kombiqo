// The morning call to today's outfit. It is written ahead of the day, so it promises only what is always true:
// a suggestion is waiting. It never names the weather, the pieces, or whether the person is dressed already.
export const MORNING_TIME = '08:30';
export type MorningCall = { /** 0 is Monday. */ day: number; title: string; body: string };
/** One text for each day of the week, so the same words come back only after a week. */
export function morningCalls(name = ''): MorningCall[] {
  const hello = name.trim() ? `Günaydın ${name.trim()}` : 'Günaydın';
  return ([
    [`${hello}, giyindin mi?`, 'Haftanın ilk kombini hazır. Gel, birlikte bakalım.'],
    ['Bugün ne giyiyorsun?', 'Dolabından senin için bir kombin seçtik. Haydi gel.'],
    [`${hello}, dolabın seni bekliyor`, 'Bugünün önerisi hazır, bir göz at.'],
    ['Giyindin mi, yoksa kararsız mısın?', 'Önerimiz hazır. İçine sinmezse birlikte değiştiririz.'],
    ['Bugün cuma, ne giysek?', 'Günün kombini hazır. Haydi gel, bakalım.'],
    [`${hello}, hafta sonu geldi`, 'Dışarı çıkmadan önce bugünün kombinine göz at.'],
    ['Pazar günü ne giyiyorsun?', 'Önerimiz hazır. Gel bak, giydiğini de işaretle.'],
  ] as const).map(([title, body], day) => ({ day, title, body }));
}
