import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData, OCCASIONS, Occasion, recommend, tastes } from './domain';
import { DayPlan, plansOn, upcoming } from './day-planner';
import { Chip } from './feature-ui';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, Section, s } from './page-ui';
import { dayLabel, WeekStrip } from './place-sheet';
import { packOutfits } from './wardrobe-tools';
import { C, T } from './theme';

type Trip = NonNullable<AppData['trips']>[number];
type Change = React.Dispatch<React.SetStateAction<AppData>>;
const piecesOf = (trip: Trip) => [...new Set(trip.outfits.flatMap(outfit => outfit.itemIds))];
const weatherOf = ({ weather }: DayPlan) => weather ? `${weather.temperature}°${weather.rain ? ', yağışlı' : ''}` : '';

/** The week, what is planned in it, and the suitcases: one calendar for every outfit that is not for right now. */
export function PlanPage({ data, onChange, onPlan }: { data: AppData; onChange: Change; onPlan: (plan?: DayPlan, date?: string) => void }) {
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
    <Section title="Valizlerin" note="Kaç gün gideceğini söyle; az parçayla çok kombin hazırlayalım.">
      {(data.trips ?? []).slice().reverse().map(entry => { const all = piecesOf(entry), ready = all.filter(id => entry.packed?.includes(id)).length; return <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={`${entry.name}, valizi aç`} onPress={() => setOpen(entry.id)} style={[s.panel, { marginBottom: 12, gap: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><Text style={[T.title(21), { color: C.ink }]}>{entry.name}</Text><Text style={s.muted}>{entry.outfits.length} kombin, {all.length} parça · {ready === all.length ? 'valiz hazır' : `${ready} parça kondu`}</Text></View><Ionicons name="chevron-forward" size={18} color={C.muted} /></View>
        <View pointerEvents="none" style={{ flexDirection: 'row', gap: 8 }}>{entry.outfits.slice(0, 3).map(outfit => <View key={outfit.id} style={{ flex: 1 }}><OutfitRack parts={partsOf(outfit, data.items)} height={96} /></View>)}</View>
      </Pressable>; })}
      <Big secondary label="Valiz hazırla" icon="briefcase-outline" onPress={() => setPacking(true)} />
    </Section>
    {old.length > 0 && <Section title="Geçmiş"><Line title={past ? 'Geçmiş planları gizle' : `${old.length} geçmiş plan`} onPress={() => setPast(!past)} last={!past} />{past && <View style={{ gap: 14, marginTop: 14 }}>{old.slice(0, 20).map(plan => <PlanCard key={plan.id} plan={plan} data={data} onPress={() => onPlan(plan)} />)}</View>}</Section>}
    {packing && <PackSheet data={data} onClose={() => setPacking(false)} onMade={made => { onChange(previous => ({ ...previous, trips: [...(previous.trips ?? []), made].slice(-12) })); setPacking(false); setTimeout(() => setOpen(made.id), 400); }} />}
    {trip && <TripPage trip={trip} data={data} onClose={() => setOpen(undefined)} onPack={id => onChange(previous => ({ ...previous, trips: previous.trips?.map(entry => entry.id === trip.id ? { ...entry, packed: entry.packed?.includes(id) ? entry.packed.filter(other => other !== id) : [...(entry.packed ?? []), id] } : entry) }))} onDelete={() => { setOpen(undefined); onChange(previous => ({ ...previous, trips: previous.trips?.filter(entry => entry.id !== trip.id) })); }} />}
  </>;
}
function PlanCard({ plan, data, onPress }: { plan: DayPlan; data: AppData; onPress: () => void }) {
  const whole = plan.id === `gun-${plan.date}`;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${dayLabel(plan.date)} ${plan.title}, planı aç`} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? .7 : 1 })}>
    <View pointerEvents="none" style={{ width: 146 }}>{plan.outfit ? <OutfitRack parts={partsOf(plan.outfit, data.items)} height={124} /> : <View style={{ height: 124, borderRadius: T.r(18), backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center', gap: 6 }}><Ionicons name="shirt-outline" size={26} color={C.green} /><Text style={s.link}>Kombin seç</Text></View>}</View>
    <View style={{ flex: 1 }}><Text style={s.muted}>{dayLabel(plan.date)}{whole ? '' : ` ${plan.time}`}</Text><Text style={[T.title(20), { color: C.ink, marginVertical: 2 }]}>{plan.title}</Text><Text style={s.muted}>{[plan.venue, weatherOf(plan)].filter(Boolean).join(' · ') || plan.occasion}</Text></View>
  </Pressable>;
}
function PackSheet({ data, onClose, onMade }: { data: AppData; onClose: () => void; onMade: (trip: Trip) => void }) {
  const [name, setName] = useState(''), [days, setDays] = useState(3), [occasion, setOccasion] = useState<Occasion>('Günlük'), [error, setError] = useState('');
  function make() {
    const outfits = packOutfits(recommend(data.items, tastes(data), occasion, data.saved, [], data.feedback, data.profile?.brands, { profile: data.profile }), days);
    if (!outfits.length) { setError(`${occasion} için temiz bir üst, bir alt (veya elbise) ve ayakkabı gerekiyor.`); return; }
    onMade({ id: `trip-${Date.now()}`, name: name.trim() || 'Kısa seyahat', outfits });
  }
  return <FullPage title="Valiz hazırla" onClose={onClose}>
    <Text style={s.label}>Nereye?</Text><TextInput accessibilityLabel="Seyahatin adı" value={name} onChangeText={setName} maxLength={60} placeholder="Örneğin Ankara" placeholderTextColor={C.muted} style={s.input} />
    <Text style={s.label}>Kaç gün?</Text><View style={{ flexDirection: 'row', gap: 7 }}>{[1, 2, 3, 4, 5, 6, 7].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: days === value }} accessibilityLabel={`${value} gün`} onPress={() => setDays(value)} style={{ flex: 1, minHeight: 46, borderRadius: T.r(13), alignItems: 'center', justifyContent: 'center', backgroundColor: days === value ? C.ink : C.panel }}><Text style={{ fontSize: 16, color: days === value ? C.white : C.ink }}>{value}</Text></Pressable>)}</View>
    <Text style={s.label}>Nasıl bir seyahat?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{OCCASIONS.map(value => <Chip key={value} label={value} selected={occasion === value} onPress={() => setOccasion(value)} />)}</View>
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 14, lineHeight: 20, marginTop: 14 }}>{error}</Text>}
    <View style={{ marginTop: 26 }}><Big label="Valizi hazırla" icon="briefcase-outline" onPress={make} /></View>
  </FullPage>;
}
function TripPage({ trip, data, onClose, onPack, onDelete }: { trip: Trip; data: AppData; onClose: () => void; onPack: (id: string) => void; onDelete: () => void }) {
  const [sure, setSure] = useState(false), pieces = piecesOf(trip).flatMap(id => data.items.find(item => item.id === id) ?? []), ready = pieces.filter(item => trip.packed?.includes(item.id)).length;
  return <FullPage title={trip.name} onClose={onClose}>
    <View style={{ gap: 16 }}>{trip.outfits.map((outfit, index) => <View key={outfit.id}><Text style={[s.text, { fontWeight: '600', marginBottom: 8 }]}>{index + 1}. gün</Text><OutfitRack parts={partsOf(outfit, data.items)} height={210} /></View>)}</View>
    <Section title="Valize koy" note={`${ready} / ${pieces.length} parça hazır`}>{pieces.map(item => { const on = !!trip.packed?.includes(item.id); return <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={item.name} onPress={() => onPack(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 52, borderBottomWidth: 1, borderColor: C.line }}><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.green : C.rail} /><Text style={[s.text, { flex: 1 }]}>{item.name}</Text>{item.laundry && <Text style={{ color: C.warningText, fontSize: 13 }}>Çamaşırda</Text>}</Pressable>; })}</Section>
    <View style={{ marginTop: 24 }}><Big secondary label={sure ? 'Evet, valizi sil' : 'Valizi sil'} onPress={() => sure ? onDelete() : setSure(true)} /></View>
  </FullPage>;
}
