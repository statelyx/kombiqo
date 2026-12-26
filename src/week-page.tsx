import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Switch } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { choicesFor } from './choices';
import { DailyOutfit, dailyOutfits } from './daily';
import { AppData, Garment, Outfit } from './domain';
import { Forecast, placeOutfit, plansOn, settledOutfit, turkeyDate } from './day-planner';
import { ageNote } from './hours';
import { basketOf, washNote } from './laundry';
import { OutfitView, partsOf } from './outfit-view';
import { Big, Line, RoundButton, s } from './page-ui';
import { dayLabel, dayName } from './place-sheet';
import { C, T } from './theme';
import { ahead } from './ahead';
import { useAhead, useGrowing } from './use-ahead';

type Props = { data: AppData; forecast?: Forecast; onChange: React.Dispatch<React.SetStateAction<AppData>>; onNotice: (text: string) => void; onOpen: (outfit: Outfit) => void; onGarment: (item: Garment) => void; onAdd: () => void; onBasket: () => void };
/** Seven days, seven outfits. Suggestions can be changed one by one and are put on their days together. */
export function WeekPage({ data, forecast, onChange, onNotice, onOpen, onGarment, onAdd, onBasket }: Props) {
  const today = turkeyDate(), [wanted, setWanted] = useState(false), { value: week, ready } = useAhead(() => dailyOutfits(data, new Date(), forecast, 7, { wanted }), [data, forecast, today, wanted]), days = week ?? [];
  const [turns, setTurns] = useState<Record<string, number>>({}), fixed = useRef({ key: '', outfits: new Map<string, Outfit>() }), key = [today, wanted, forecast?.chosenWith?.at, data.items.length, data.items.filter(item => item.laundry).map(item => item.id).join(), data.preferences.directions].join('|');
  if (ready && fixed.current.key !== key) fixed.current = { key, outfits: new Map() };
  const washing = basketOf(data.items).length, built = useGrowing(days.length);
  // The other outfits of each day are prepared while the person looks, so that the next one is there at the first tap.
  useEffect(() => { let here = true; void (async () => { for (const day of days) if (!await ahead(() => choicesFor(data, turkeyDate(day.date), day.outfit, day.chosenFor), () => !here)) return; })().catch(() => {}); return () => { here = false; }; }, [week, data]);
  if (!week) return <View style={{ gap: 30 }}>{[0, 1, 2].map(row => <OutfitView key={row} parts={[]} height={210} />)}</View>;
  if (!days.length) return <View style={[s.panel, { padding: 20, gap: 12 }]}><Text style={[T.title(23), { color: C.ink }]}>Haftan için birkaç parça daha</Text><Text style={s.muted}>Yedi günü kurmak için temiz bir üst, bir alt (veya elbise) ve ayakkabı gerekiyor.</Text>{washing > 0 && <Big label={`Kirli sepetine bak · ${washing}`} icon="basket-outline" onPress={onBasket} />}<Big secondary={washing > 0} label="Parça ekle" icon="add" onPress={onAdd} /></View>;
  const rows = days.map(day => {
    const date = turkeyDate(day.date), settled = !!settledOutfit(data, date);
    // The first suggestion of a day stays while other days are being settled.
    if (ready && !settled && !fixed.current.outfits.has(date)) fixed.current.outfits.set(date, day.outfit);
    const first = settled ? day.outfit : fixed.current.outfits.get(date) ?? day.outfit, turn = settled ? 0 : turns[date] ?? 0;
    const outfit = turn ? (choices => choices[turn % choices.length])(choicesFor(data, date, first, day.chosenFor)) : first;
    return { day, date, settled, outfit: partsOf(outfit, data.items).length === outfit.itemIds.length ? outfit : day.outfit };
  });
  const open = rows.filter(row => !row.settled);
  const settle = (chosen: typeof rows) => { onChange(previous => chosen.reduce((next, row) => placeOutfit(next, row.outfit, row.date), previous)); onNotice(chosen.length > 1 ? `${chosen.length} günün kombini hazır. Her sabah Bugün sayfasında seni bekleyecek.` : `${dayLabel(chosen[0].date)} için hazır.`); };
  return <View style={{ gap: 18 }}>
    <View style={[s.panel, { padding: 18, gap: 12 }]}><View><Text style={[T.title(25), { color: C.ink }]}>{open.length ? 'Haftan hazır.' : 'Haftan tamam.'}</Text><Text style={s.muted}>{open.length ? 'Beğenmediğini değiştir, sonra hepsini günlerine koy.' : 'Yedi günün de kombini belli. İstediğini dokunup değiştirebilirsin.'}</Text>{!!ageNote(forecast?.fetchedAt) && <Text style={[s.muted, { fontSize: 12, marginTop: 4 }]}>Hava: {ageNote(forecast?.fetchedAt)}</Text>}</View>
      <View style={{ flexDirection: 'row', gap: 5 }}>{rows.map(row => <View key={row.date} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: row.settled ? C.coral : C.line }} />)}</View>
      {data.items.some(item => item.wanted) && open.length > 0 && <Line icon="bag-outline" title="Almak istediklerimle dene" detail="Haftana ne katacaklarını gör" last><Switch accessibilityLabel="Almak istediklerimle dene" value={wanted} onValueChange={setWanted} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>}
      {open.length > 0 && <Big label={open.length === rows.length ? 'Haftamı bu kombinlerle kur' : `Kalan ${open.length} günü de kur`} icon="checkmark" onPress={() => settle(open)} />}</View>
    {rows.slice(0, built).map(row => <DayRow key={row.date} {...row} plans={plansOn(data, row.date).filter(plan => plan.id !== `gun-${row.date}`).map(plan => `${plan.time} ${plan.title}`)} data={data} onGarment={onGarment} onEdit={() => onOpen(row.outfit)} onTurn={() => setTurns(now => ({ ...now, [row.date]: (now[row.date] ?? 0) + 1 }))} onSettle={() => settle([row])} />)}
  </View>;
}
function DayRow({ day, date, settled, outfit, plans, data, onGarment, onEdit, onTurn, onSettle }: { day: DailyOutfit; date: string; settled: boolean; outfit: Outfit; plans: string[]; data: AppData; onGarment: (item: Garment) => void; onEdit: () => void; onTurn: () => void; onSettle: () => void }) {
  const { weather } = day, today = date === turkeyDate();
  return <View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
      <View style={{ width: 48, height: 52, borderRadius: T.r(15), alignItems: 'center', justifyContent: 'center', backgroundColor: today ? C.ink : C.panel }}><Text style={{ fontSize: 11, color: today ? C.white : C.muted }}>{dayName(date)}</Text><Text style={[T.title(20), { color: today ? C.white : C.ink }]}>{Number(date.slice(8))}</Text></View>
      <View style={{ flex: 1 }}><Text numberOfLines={2} style={[T.title(20), { color: C.ink }]}>{outfit.title}</Text><Text numberOfLines={1} style={s.muted}>{settled && !(today && data.worn?.date === date) && washNote(outfit, data.items) || (plans.length ? plans.join(', ') : settled ? 'Güne kondu' : 'Öneri')}</Text></View>
      {weather && <View accessible accessibilityLabel={weather.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name={weather.rain ? 'rainy' : weather.night ? 'moon' : 'partly-sunny'} size={17} color={weather.rain ? '#6F93BE' : weather.night ? '#8A8FBC' : '#DFA548'} /><Text style={[s.text, { fontWeight: '600' }]}>{weather.temperature}</Text></View>}
    </View>
    <OutfitView parts={partsOf(outfit, data.items)} height={210} right={settled ? 50 : 104} onSelect={onGarment} />
    <View style={{ position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', gap: 8 }}>{settled ? <Pill icon="create-outline" label={`${dayLabel(date)}, kombini düzenle`} onPress={onEdit} /> : <><Pill icon="shuffle" label={`${dayLabel(date)} için başka kombin`} onPress={onTurn} /><Pill icon="checkmark" label={`${dayLabel(date)} için bunu seç`} onPress={onSettle} /></>}</View>
  </View>;
}
const Pill = (props: { icon: 'shuffle' | 'checkmark' | 'create-outline'; label: string; onPress: () => void }) => <View style={{ borderRadius: 23, backgroundColor: C.bg }}><RoundButton {...props} /></View>;
