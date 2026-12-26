import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Switch } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData, OCCASIONS, Occasion, toggleValue } from './domain';
import { addDays, prettyDate } from './day-date';
import { CITIES, Forecast, turkeyDate } from './day-planner';
import { Chip } from './feature-ui';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, Section, s } from './page-ui';
import { SelectList } from './profile';
import { LONGEST_TRIP, PLACES, tripOutfits, TripWeather } from './trip';
import { C, T } from './theme';
import { fetchWeather } from './weather-client';
import { MonthGrid } from './when';

export type SavedTrip = NonNullable<AppData['trips']>[number];
export const piecesOf = (trip: SavedTrip) => [...new Set(trip.outfits.flatMap(outfit => outfit.itemIds))];
export const span = (start: string, end: string) => { const day = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' }); return start === end ? day(start) : `${start.slice(0, 7) === end.slice(0, 7) ? Number(start.slice(8)) : day(start)} – ${day(end)}`; };
const count = (start: string, end: string) => Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
const NAMES = PLACES.map(place => place.name);

function Sky({ weather }: { weather: TripWeather }) {
  return <View accessible accessibilityLabel={`${weather.low} ile ${weather.high} derece arası${weather.rain ? ', yağmur olabilir' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name={weather.rain ? 'rainy' : 'partly-sunny'} size={17} color={weather.rain ? '#6F93BE' : '#DFA548'} /><Text style={[s.text, { fontWeight: '600' }]}>{weather.low}° / {weather.high}°</Text></View>;
}
/** Where, when and what for; the outfits for exactly those days follow underneath. */
export function TripMaker({ data, onClose, onMade }: { data: AppData; onClose: () => void; onMade: (trip: SavedTrip) => void }) {
  const today = turkeyDate(), [place, setPlace] = useState(''), [start, setStart] = useState(''), [end, setEnd] = useState(''), [occasions, setOccasions] = useState<Occasion[]>(['Günlük']), [wanted, setWanted] = useState(false), [loaded, setLoaded] = useState<{ place: string; forecast: Forecast }>();
  // The forecast service knows Turkish cities; other places use what is usual there at that time of year.
  useEffect(() => { let active = true; const city = CITIES.find(entry => entry.name === place); if (city) fetchWeather(city).then(forecast => { if (active) setLoaded({ place, forecast }); }).catch(() => {}); return () => { active = false; }; }, [place]);
  const forecast = loaded?.place === place ? loaded.forecast : undefined, ready = !!place && !!start, last = end || start;
  const plan = useMemo(() => ready ? tripOutfits(data, { place, start, end: last, occasions, wanted }, forecast) : undefined, [data, ready, place, start, last, occasions, wanted, forecast]);
  function pick(date: string) { if (!start || end || date < start) { setStart(date); setEnd(''); } else setEnd(date > addDays(start, LONGEST_TRIP - 1) ? addDays(start, LONGEST_TRIP - 1) : date); }
  const usual = plan?.days.some(day => day.weather?.source === 'climate');
  return <FullPage title="Seyahatini hazırla" onClose={onClose}>
    <SelectList label="Nereye gidiyorsun?" options={NAMES} values={place ? [place] : []} onChange={values => setPlace(values[0])} />
    <Text style={s.label}>Hangi günler?</Text><View style={[s.panel, { padding: 10 }]}><MonthGrid value={start || today} until={last || undefined} empty={!start} data={data} onPick={pick} /><Text accessibilityLiveRegion="polite" style={[s.text, { textAlign: 'center', fontWeight: '600', paddingBottom: 6 }]}>{!start ? 'Gidiş gününe dokun' : end ? `${span(start, end)}, ${count(start, end)} gün` : `${span(start, start)} gidiş. Şimdi dönüş gününe dokun`}</Text></View>
    <Text style={s.label}>Neler yapacaksın?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{OCCASIONS.map(value => <Chip key={value} label={value} selected={occasions.includes(value)} onPress={() => setOccasions(now => { const next = toggleValue(now, value); return next.length ? next : now; })} />)}</View>
    {data.items.some(item => item.wanted) && <View style={{ marginTop: 14 }}><Line icon="bag-outline" title="Almak istediklerimi de kullan" detail="Gitmeden almaya değer mi, burada gör" last><Switch accessibilityLabel="Almak istediklerimi de kullan" value={wanted} onValueChange={setWanted} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line></View>}
    {plan && <Section title={plan.days.length ? `${place} kombinlerin` : 'Henüz olmadı'} note={plan.days.length ? `${plan.days.length} gün, valizde ${plan.pack.length} parça.${usual ? ' Yanında “mevsim ortalaması” yazan günlerin havası tahmin değil, bu ayın uzun yıllar ortalaması.' : ''}` : undefined}>
      {!!plan.missing && <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', borderRadius: T.r(16), backgroundColor: C.navActive, padding: 14, marginBottom: 14 }}><Ionicons name="alert-circle-outline" size={20} color={C.coral} /><Text style={[s.text, { flex: 1 }]}>{plan.missing}</Text></View>}
      <View style={{ gap: 20 }}>{plan.days.map(day => <View key={day.date}><DayHead date={day.date} weather={day.weather} title={day.outfit.title} /><OutfitRack parts={partsOf(day.outfit, data.items)} height={210} /></View>)}</View>
      {plan.days.length > 0 && <View style={{ marginTop: 20 }}><Big label="Seyahatimi kaydet" icon="briefcase-outline" onPress={() => onMade({ id: `trip-${Date.now()}`, name: place, outfits: plan.days.map(day => day.outfit), days: plan.days.map(({ date, weather, outfit }) => ({ date, weather, outfitId: outfit.id })) })} /></View>}
    </Section>}
  </FullPage>;
}
function DayHead({ date, title, weather }: { date: string; title: string; weather?: TripWeather }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}><View style={{ flex: 1 }}><Text style={s.muted}>{prettyDate(date)}</Text><Text style={[T.title(20), { color: C.ink }]}>{title}</Text></View>{weather && <View style={{ alignItems: 'flex-end' }}><Sky weather={weather} />{weather.source === 'climate' && <Text style={[s.muted, { fontSize: 12 }]}>mevsim ortalaması</Text>}</View>}</View>;
}
/** A saved trip: its days, and the suitcase to tick off. */
export function TripPage({ trip, data, onClose, onPack, onPlace, onDelete }: { trip: SavedTrip; data: AppData; onClose: () => void; onPack: (id: string) => void; onPlace: () => void; onDelete: () => void }) {
  const [sure, setSure] = useState(false), pieces = piecesOf(trip).flatMap(id => data.items.find(item => item.id === id) ?? []), ready = pieces.filter(item => trip.packed?.includes(item.id)).length;
  const days = trip.days?.flatMap(day => { const outfit = trip.outfits.find(entry => entry.id === day.outfitId); return outfit ? [{ ...day, outfit }] : []; });
  return <FullPage title={trip.name} onClose={onClose}>
    <View style={{ gap: 20 }}>{days ? days.map(day => <View key={day.date}><DayHead date={day.date} weather={day.weather} title={day.outfit.title} /><OutfitRack parts={partsOf(day.outfit, data.items)} height={210} /></View>) : trip.outfits.map((outfit, index) => <View key={index}><Text style={[s.text, { fontWeight: '600', marginBottom: 8 }]}>{index + 1}. gün</Text><OutfitRack parts={partsOf(outfit, data.items)} height={210} /></View>)}</View>
    {!!days?.length && days[days.length - 1].date >= turkeyDate() && <View style={{ marginTop: 18 }}><Big label="Kombinleri günlerine koy" icon="calendar-outline" onPress={onPlace} /></View>}
    <Section title="Valize koy" note={`${ready} / ${pieces.length} parça hazır`}>{pieces.map(item => { const on = !!trip.packed?.includes(item.id), note = item.wanted ? 'Almak istiyorsun' : item.laundry ? 'Kirli sepetinde' : ''; return <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={item.name} onPress={() => onPack(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 52, borderBottomWidth: 1, borderColor: C.line }}><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.green : C.rail} /><Text style={[s.text, { flex: 1 }]}>{item.name}</Text>{!!note && <Text style={{ color: C.warningText, fontSize: 13 }}>{note}</Text>}</Pressable>; })}</Section>
    <View style={{ marginTop: 24 }}><Big secondary label={sure ? 'Evet, seyahati sil' : 'Seyahati sil'} onPress={() => sure ? onDelete() : setSure(true)} /></View>
  </FullPage>;
}
