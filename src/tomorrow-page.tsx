import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { choicesFor } from './choices';
import { DayPlan, Forecast, turkeyDate } from './day-planner';
import type { AppData, Outfit } from './domain';
import { MEAL_ICON } from './food-catalog';
import { detailText } from './health';
import { HourlyWeather } from './hourly-weather';
import { ageNote, outlook } from './hours';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, Section, s } from './page-ui';
import { C, T } from './theme';
import { reminders, tomorrowOf } from './tomorrow';
import { Wellness, canSwap, swapMeal, total } from './wellness';
import { Tile, range } from './wellness-ui';

const fullDay = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
type Props = {
  data: AppData; forecast?: Forecast; onClose: () => void; onReady: (date: string, outfit?: Outfit, planId?: string) => void; onWellness: (change: (previous: Wellness) => Wellness) => void;
  onPlan: (plan?: DayPlan, date?: string) => void; onCity: () => void; onHealth: () => void; onMenu: () => void; onAdd: () => void;
};
/** The evening page: the next morning's weather, clothes, meals and medicines together, so that nothing is left to think about. */
export function TomorrowPage({ data, forecast, onClose, onReady, onWellness, ...on }: Props) {
  // The page stays on the morning it was opened for.
  const [now] = useState(() => new Date()), next = useMemo(() => tomorrowOf(data, now, forecast), [data, forecast, now]), { date, weather, chosenFor, hours, meals, doses, plans, workout } = next, warmth = `${chosenFor?.low}|${chosenFor?.rain}|${chosenFor?.wind}`;
  const choices = useMemo(() => choicesFor(data, date, next.outfit, chosenFor), [data, date, next.outfit, warmth]), [turn, setTurn] = useState(0);
  const outfit = choices.length ? choices[turn % choices.length] : undefined, parts = outfit ? partsOf(outfit, data.items) : [], tips = reminders(parts, weather), settled = !!next.planId && turn % Math.max(1, choices.length) === 0;
  const sum = total(meals.map(meal => meal.nutrition)), spread = meals.reduce((all, meal) => all + (meal.nutrition.spread ?? 0), 0), word = date === turkeyDate(now) ? 'Bugün' : 'Yarın';
  return <FullPage title="Yarına hazırım" onClose={onClose} footer={<View style={{ paddingHorizontal: 22, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}><View style={{ width: '100%', maxWidth: 656, alignSelf: 'center' }}><Big label={settled ? 'Hazırım, iyi geceler' : outfit ? 'Bu kombinle hazırım' : 'Hazırım, iyi geceler'} icon="moon-outline" onPress={() => onReady(date, settled ? undefined : outfit, next.planId)} /></View></View>}>
    <Text style={s.kicker}>{fullDay(date)}</Text>
    <Text accessibilityRole="header" style={[T.title(32), { color: C.ink }]}>{weather ? `${word} ${weather.temperature}${weather.rain ? ',\nyağış var.' : '.'}` : settled ? 'Kombinin seçildi.' : `${word} için\nher şey burada.`}</Text>
    {outfit ? <View style={{ marginTop: 16 }}>
      <OutfitRack parts={parts} height={290} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 }}><View style={{ flex: 1 }}><Text style={[T.title(22), { color: C.ink }]}>{outfit.title}</Text><Text style={s.muted}>{settled ? 'Bu kombini seçtin.' : outfit.reason}</Text></View>{choices.length > 1 && <Big secondary label="Değiştir" icon="shuffle" onPress={() => setTurn(value => value + 1)} />}</View>
    </View> : <View style={[s.panel, { marginTop: 16, gap: 12, padding: 20 }]}><Text style={[T.title(22), { color: C.ink }]}>Kombin için birkaç parça daha</Text><Text style={s.muted}>Temiz bir üst, bir alt (veya elbise) ve ayakkabı olunca yarının kombini burada görünür.</Text><Big label="Parça ekle" icon="add" onPress={on.onAdd} /></View>}
    {tips.length > 0 && <View style={[s.panel, { marginTop: 14, paddingVertical: 2 }]}>{tips.map((tip, i) => <Line key={tip.title} {...tip} last={i === tips.length - 1} />)}</View>}
    {hours.length > 1 ? <Section title={`${word === 'Bugün' ? 'Günün' : 'Yarının'} havası`} note={outlook(hours)}><View style={[s.panel, { padding: 6 }]}><HourlyWeather hours={hours} now={false} /></View></Section>
      : data.weatherCity === undefined && !data.weatherHere ? <Line icon="partly-sunny-outline" title="Şehrini seç" detail="Kombinin havaya göre gelsin" onPress={on.onCity} /> : (data.weatherCity || data.weatherHere) && !weather ? <Text style={[s.muted, { marginTop: 14 }]}>Yarının havası henüz yok, bağlantı gelince burada görünür. Kombin mevsime göre seçildi.</Text> : null}
    {meals.length > 0 && <Section title="Öğünlerin" note={`${spread ? 'Yaklaşık ' : ''}${range(sum.kcal, spread)}. Akşamdan karar ver, sabah düşünme.`}>{meals.map((planned, i) => { const { meal, nutrition } = planned; return <Line key={meal.slot} title={meal.name} detail={`${meal.slot} · ${range(nutrition.kcal, nutrition.spread ?? 0)}`} tile={<Tile icon={MEAL_ICON[meal.slot]} />} action={canSwap(data.wellness!, meal.slot) ? 'Değiştir' : undefined} actionLabel={`${meal.slot} öğününü değiştir`} onAction={() => onWellness(w => swapMeal(w, date, meal.slot))} last={i === meals.length - 1} />; })}</Section>}
    {doses.length > 0 && <Section title="İlaç ve vitaminlerin">{doses.map((dose, i) => <Line key={dose.key} icon="medkit-outline" title={`${dose.time} ${dose.item.name}`} detail={detailText(dose.item) || undefined} onPress={on.onHealth} last={i === doses.length - 1} />)}</Section>}
    <Section title="Planların">
      {workout && <Line icon="walk-outline" title={workout.title} detail={workout.detail} />}
      {plans.map(plan => <Line key={plan.id} icon="calendar-outline" title={`${plan.time} ${plan.title}`} detail={plan.outfit ? 'Kombinin hazır' : 'Kombini henüz seçilmedi'} onPress={() => on.onPlan(plan)} />)}
      <Line icon="add-outline" title="Plan ekle" detail="Yemek, iş, davet: kombini ona göre gelsin" onPress={() => on.onPlan(undefined, date)} />
      {!data.wellness && <Line icon="restaurant-outline" title="Öğünlerini de burada gör" detail="Beslenme planını oluştur" onPress={on.onMenu} />}
      {!data.health?.items.length && <Line icon="medkit-outline" title="İlaç ve vitaminlerini de burada gör" detail="Saatlerini bir kez yaz" onPress={on.onHealth} last />}
    </Section>
    {weather && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16 }}><Ionicons name="information-circle-outline" size={14} color={C.muted} /><Text style={[s.muted, { fontSize: 12, flex: 1 }]}>Hava: MET Norway, CC BY 4.0. {ageNote(forecast?.fetchedAt) ? `${ageNote(forecast?.fetchedAt)}, bağlantı gelince yenilenir.` : 'Tahmin sabaha kadar değişebilir.'}</Text></View>}
  </FullPage>;
}
