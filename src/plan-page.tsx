import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData } from './domain';
import { DayPlan, placeOutfit, plansOn, turkeyDate, upcoming } from './day-planner';
import { washNote } from './laundry';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, Line, Section, s } from './page-ui';
import { dayLabel, WeekStrip } from './place-sheet';
import { piecesOf, span, TripMaker, TripPage } from './trip-page';
import { C, T } from './theme';

type Change = React.Dispatch<React.SetStateAction<AppData>>;
const weatherOf = ({ weather }: DayPlan) => weather ? `${weather.temperature}°${weather.rain ? ', yağışlı' : ''}` : '';

/** The week, what is planned in it, and the suitcases: one calendar for every outfit that is not for right now. */
export function PlanPage({ data, onChange, onNotice, onPlan }: { data: AppData; onChange: Change; onNotice: (text: string) => void; onPlan: (plan?: DayPlan, date?: string) => void }) {
  const [day, setDay] = useState<string>(), [past, setPast] = useState(false), [packing, setPacking] = useState(false), [open, setOpen] = useState<string>();
  const next = upcoming(data), ids = new Set(next.map(plan => plan.id)), old = (data.plans ?? []).filter(plan => !ids.has(plan.id)).sort((a, b) => b.date.localeCompare(a.date));
  const shown = day ? plansOn(data, day) : next, trip = data.trips?.find(entry => entry.id === open);
  return <>
    <WeekStrip data={data} value={day} onChange={date => setDay(day === date ? undefined : date)} />
    <View style={{ gap: 14, marginTop: 18 }}>
      {shown.map(plan => <PlanCard key={plan.id} plan={plan} data={data} onPress={() => onPlan(plan)} />)}
      {!shown.length && <View style={[s.panel, { padding: 20, gap: 12 }]}><Text style={[T.title(22), { color: C.ink }]}>{day ? `${dayLabel(day)} boş` : 'Önündeki günler boş'}</Text><Text style={s.muted}>Planını ekle, kombini havaya ve gideceğin yere göre gelsin.</Text></View>}
      <Big secondary={shown.length > 0} label={day ? `${dayLabel(day)} için plan ekle` : 'Plan ekle'} icon="add" onPress={() => onPlan(undefined, day)} />
    </View>
    <Section title="Seyahatlerin" note="Yeri ve tarihi seç; kombinlerin o günlerin havasına göre, valizin en az parçayla hazır olsun.">
      {(data.trips ?? []).slice().reverse().map(entry => { const all = piecesOf(entry), ready = all.filter(id => entry.packed?.includes(id)).length; return <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={`${entry.name}, seyahati aç`} onPress={() => setOpen(entry.id)} style={[s.panel, { marginBottom: 12, gap: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><Text style={[T.title(21), { color: C.ink }]}>{entry.name}</Text><Text style={s.muted}>{entry.days?.length ? `${span(entry.days[0].date, entry.days[entry.days.length - 1].date)} · ` : `${entry.outfits.length} kombin, `}{all.length} parça · {ready === all.length ? 'valiz hazır' : `${ready} parça kondu`}</Text></View><Ionicons name="chevron-forward" size={18} color={C.muted} /></View>
        <View pointerEvents="none" style={{ flexDirection: 'row', gap: 8 }}>{entry.outfits.slice(0, 3).map((outfit, index) => <View key={index} style={{ flex: 1 }}><OutfitRack parts={partsOf(outfit, data.items)} height={96} /></View>)}</View>
      </Pressable>; })}
      <Big secondary label="Seyahat ekle" icon="airplane-outline" onPress={() => setPacking(true)} />
    </Section>
    {old.length > 0 && <Section title="Geçmiş"><Line title={past ? 'Geçmiş planları gizle' : `${old.length} geçmiş plan`} onPress={() => setPast(!past)} last={!past} />{past && <View style={{ gap: 14, marginTop: 14 }}>{old.slice(0, 20).map(plan => <PlanCard key={plan.id} plan={plan} data={data} onPress={() => onPlan(plan)} />)}</View>}</Section>}
    {packing && <TripMaker data={data} onClose={() => setPacking(false)} onMade={made => { onChange(previous => ({ ...previous, trips: [...(previous.trips ?? []), made].slice(-12) })); setPacking(false); setTimeout(() => setOpen(made.id), 400); }} />}
    {trip && <TripPage trip={trip} data={data} onClose={() => setOpen(undefined)} onPlace={() => { setOpen(undefined); onNotice(`${trip.name} kombinlerin günlerine kondu. O sabahlar Bugün sayfasında seni bekleyecek.`); onChange(previous => (trip.days ?? []).reduce((next, day) => { const outfit = trip.outfits.find(entry => entry.id === day.outfitId); return outfit && day.date >= turkeyDate() ? placeOutfit(next, outfit, day.date) : next; }, previous)); }} onPack={id => onChange(previous => ({ ...previous, trips: previous.trips?.map(entry => entry.id === trip.id ? { ...entry, packed: entry.packed?.includes(id) ? entry.packed.filter(other => other !== id) : [...(entry.packed ?? []), id] } : entry) }))} onDelete={() => { setOpen(undefined); onChange(previous => ({ ...previous, trips: previous.trips?.filter(entry => entry.id !== trip.id) })); }} />}
  </>;
}
function PlanCard({ plan, data, onPress }: { plan: DayPlan; data: AppData; onPress: () => void }) {
  const whole = plan.id === `gun-${plan.date}`, wash = plan.outfit && plan.date >= turkeyDate() && data.worn?.date !== plan.date ? washNote(plan.outfit, data.items) : '';
  return <Pressable accessibilityRole="button" accessibilityLabel={`${dayLabel(plan.date)} ${plan.title}, planı aç`} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? .7 : 1 })}>
    <View pointerEvents="none" style={{ width: 146 }}>{plan.outfit ? <OutfitRack parts={partsOf(plan.outfit, data.items)} height={124} /> : <View style={{ height: 124, borderRadius: T.r(18), backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center', gap: 6 }}><Ionicons name="shirt-outline" size={26} color={C.green} /><Text style={s.link}>Kombin seç</Text></View>}</View>
    <View style={{ flex: 1 }}><Text style={s.muted}>{dayLabel(plan.date)}{whole ? '' : ` ${plan.time}`}</Text><Text style={[T.title(20), { color: C.ink, marginVertical: 2 }]}>{plan.title}</Text><Text style={s.muted}>{[plan.venue, weatherOf(plan)].filter(Boolean).join(' · ') || plan.occasion}</Text>{!!wash && <Text style={[s.muted, { color: C.warningText }]}>{wash}</Text>}</View>
  </Pressable>;
}
