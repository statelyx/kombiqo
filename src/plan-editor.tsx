import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Switch, TextInput } from './controls';
import { calendarChoices, CalendarChoice } from './calendar-access';
import { AppData, OCCASIONS, Occasion, Outfit } from './domain';
import { CITIES, DayPlan, dayOutfits, Forecast, planRange, turkeyDate, Weather, weatherForPlan } from './day-planner';
import { Chip } from './feature-ui';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, Section, s } from './page-ui';
import { SelectList } from './profile';
import { placeNamed as known } from './location';
import { C, T } from './theme';
import { HourlyWeather } from './hourly-weather';
import { hoursFrom } from './hours';
import { nextHours, WhenField } from './when';
import { fetchWeather } from './weather-client';

const NO_CITY = 'Havayı kullanma';
type Props = { data: AppData; plan?: DayPlan; date?: string; onClose: () => void; onSave: (plan: DayPlan) => void; onDelete: (id: string) => void; onOpen: (outfit: Outfit, plan: DayPlan) => void };

/** One plan: what, when, where. The forecast is fetched for those hours and the outfits follow from it. */
export function PlanEditor({ data, plan: saved, date, onClose, onSave, onDelete, onOpen }: Props) {
  const [plan, setPlan] = useState<DayPlan>(() => saved ? { ...saved } : { id: `day-${Date.now()}`, title: '', ...nextHours(date ?? turkeyDate()), city: data.weatherCity ?? '', venue: '', outdoors: true, occasion: 'Günlük' });
  const [events, setEvents] = useState<CalendarChoice[]>([]), [notice, setNotice] = useState(''), [ideas, setIdeas] = useState<Outfit[]>(), [busy, setBusy] = useState(false), [sure, setSure] = useState(false);
  const [manual, setManual] = useState(saved?.weather?.source === 'manual'), [temperature, setTemperature] = useState(saved?.weather?.source === 'manual' ? String(saved.weather.temperature) : ''), [rain, setRain] = useState(!!saved?.weather?.rain);
  const [forecast, setForecast] = useState<Forecast>();
  useEffect(() => { let active = true; setForecast(undefined); const place = known(plan.city); if (place) fetchWeather(place).then(found => { if (active) setForecast(found); }).catch(() => {}); return () => { active = false; }; }, [plan.city]);
  const { start, end } = planRange(plan), all = hoursFrom(forecast, Date.now(), 240), ahead = all.filter(hour => hour.time >= +start - 7200000 && hour.time <= +end + 7200000);
  const revision = useRef(0);
  // A changed plan needs new suggestions; the outfit already chosen stays until another one is picked.
  function patch(values: Partial<DayPlan>) { revision.current++; setPlan(previous => ({ ...previous, ...values })); setIdeas(undefined); setNotice(''); }
  async function suggest() {
    const turn = ++revision.current; setNotice('');
    try { planRange(plan); } catch (error) { setNotice((error as Error).message); return; }
    let weather: Weather | undefined, note = '';
    if (manual) {
      const degrees = Number(temperature.trim().replace(',', '.'));
      if (!temperature.trim() || !Number.isFinite(degrees) || degrees < -60 || degrees > 60) { setNotice('Sıcaklığı −60 ile 60 arasında yaz.'); return; }
      weather = { temperature: degrees, wind: 0, rain, source: 'manual' };
    } else if (known(plan.city)) {
      setBusy(true);
      try { weather = weatherForPlan(await fetchWeather(known(plan.city)!), plan); if (!weather) note = 'Bu saatler için henüz tahmin yok. Kombinler tarzına ve planına göre seçildi.'; }
      catch { note = 'Hava tahmini alınamadı. Kombinler tarzına ve planına göre seçildi.'; }
      finally { setBusy(false); }
    }
    if (turn !== revision.current) return;
    const next = { ...plan, weather }, found = dayOutfits(data, next);
    setPlan(next); setIdeas(found);
    setNotice(found.length ? note : `${plan.occasion} için temiz bir üst, bir alt (veya elbise) ve ayakkabı gerekiyor.`);
  }
  function save(outfit = plan.outfit) {
    try { planRange(plan); } catch (error) { setNotice((error as Error).message); return; }
    onSave({ ...plan, title: plan.title.trim() || 'Günün planı', outfit });
  }
  async function readCalendar() {
    const turn = revision.current;
    try { planRange(plan); const found = await calendarChoices(plan.date); if (turn !== revision.current) return; setEvents(found); setNotice(found.length ? '' : 'Bu tarihte etkinlik yok.'); }
    catch (error) { setNotice((error as Error).message); }
  }
  function take(event: CalendarChoice) {
    const local = (value: string) => new Date(Date.parse(value) + 10800000).toISOString();
    patch({ title: event.title.slice(0, 80), venue: event.location.slice(0, 120), date: local(event.start).slice(0, 10), time: event.allDay ? '09:00' : local(event.start).slice(11, 16), endTime: event.allDay ? '18:00' : local(event.end).slice(11, 16) }); setEvents([]);
  }
  const field = (label: string, value: string, change: (value: string) => void, placeholder = '', length = 80) => <><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={change} placeholder={placeholder} placeholderTextColor={C.muted} maxLength={length} style={s.input} /></>;
  return <FullPage title={saved ? 'Planı düzenle' : 'Plan ekle'} onClose={onClose} footer={<View style={{ borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 22, paddingVertical: 10 }}><Big label={plan.outfit ? 'Kombinle birlikte kaydet' : 'Planı kaydet'} icon="checkmark" onPress={() => save()} /></View>}>
    <Line icon="calendar-outline" title="Telefon takviminden al" detail="Etkinlik metinleri cihazında kalır" onPress={() => { void readCalendar(); }} />
    {events.map(event => <Line key={event.id + event.start} title={event.title} detail={event.allDay ? 'Tüm gün' : undefined} action="Al" onAction={() => take(event)} />)}
    {field('Ne yapıyorsun?', plan.title, title => { setPlan(previous => ({ ...previous, title })); }, 'Arkadaşlarla akşam yemeği')}
    <Text style={s.label}>Ne zaman?</Text><WhenField value={plan} data={data} hours={all} onChange={when => { if (when.date !== plan.date) setEvents([]); patch(when); }} />
    {!manual && known(plan.city) && <View style={{ marginTop: 12 }}>{ahead.length > 1 ? <><Text style={[s.muted, { marginBottom: 4 }]}>{plan.city}, planının saatleri</Text><HourlyWeather hours={ahead} now={false} mark={{ from: Math.floor(+start / 3600000) * 3600000, to: +end }} /></> : forecast && <Text style={s.muted}>Bu saatlerin tahmini henüz yok. Gün yaklaşınca saat saat burada görünür.</Text>}</View>}
    <Text style={s.label}>Nasıl bir plan?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{OCCASIONS.map(value => <Chip key={value} label={value} selected={plan.occasion === value} onPress={() => patch({ occasion: value as Occasion })} />)}</View>
    {field('Nerede? İsteğe bağlı', plan.venue, venue => setPlan(previous => ({ ...previous, venue })), 'Sahilde bir kafe, ofis…', 120)}
    <View style={{ marginTop: 16 }}><SelectList row label="Hava için şehir" options={[...new Set([NO_CITY, ...(data.weatherCity ? [data.weatherCity] : []), ...CITIES.map(city => city.name)])]} values={[plan.city || NO_CITY]} onChange={([city]) => patch({ city: city === NO_CITY ? '' : city })} />
      <Line title="Açık havada olacağım"><Switch accessibilityLabel="Açık havada olacağım" value={plan.outdoors} onValueChange={outdoors => patch({ outdoors })} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>
      <Line title="Havayı kendim yazayım" last={!manual}><Switch accessibilityLabel="Havayı kendim yazayım" value={manual} onValueChange={value => { setManual(value); patch({}); }} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>
      {manual && <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}><View style={{ flex: 1 }}>{field('Kaç derece?', temperature, value => { setTemperature(value); patch({}); }, '20', 5)}</View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}><Text style={s.text}>Yağış var</Text><Switch accessibilityLabel="Yağış var" value={rain} onValueChange={value => { setRain(value); patch({}); }} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></View></View>}
    </View>
    <Section title="Kombinin">
      {plan.outfit && !ideas && <View style={{ marginBottom: 14 }}><OutfitRack parts={partsOf(plan.outfit, data.items)} height={230} /></View>}
      {!ideas && <Big secondary={!!plan.outfit} disabled={busy} label={busy ? 'Havaya bakılıyor…' : plan.outfit ? 'Başka kombin öner' : 'Bu plana kombin öner'} icon="sparkles-outline" onPress={() => { void suggest(); }} />}{busy && <ActivityIndicator color={C.coral} style={{ marginTop: 12 }} />}
      {!!notice && <Text accessibilityLiveRegion="polite" style={[s.muted, { marginTop: 10 }]}>{notice}</Text>}
      {ideas && plan.weather && <Text style={[s.muted, { marginBottom: 10 }]}>{plan.weather.temperature}°{plan.weather.rain ? ', yağışlı' : ', yağış beklenmiyor'}. Birini seç.</Text>}
      {ideas && ideas.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>{ideas.map(outfit => { const on = plan.outfit?.id === outfit.id; return <Pressable key={outfit.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={partsOf(outfit, data.items).map(item => item.name).join(', ')} onPress={() => setPlan(previous => ({ ...previous, outfit }))} style={{ width: 262, borderRadius: T.r(26), borderWidth: 2, borderColor: on ? C.ink : 'transparent', padding: 3 }}><View pointerEvents="none"><OutfitRack parts={partsOf(outfit, data.items)} height={220} /></View></Pressable>; })}</ScrollView>}
      {plan.outfit && <View style={{ marginTop: 12 }}><Big secondary label="Parça değiştir" onPress={() => { try { planRange(plan); onOpen(plan.outfit!, plan); } catch (error) { setNotice((error as Error).message); } }} /></View>}
    </Section>
    {known(plan.city) && !manual && <Text accessibilityRole="link" onPress={() => { Linking.openURL('https://api.met.no/doc/License').catch(() => {}); }} style={[s.muted, { fontSize: 12, marginTop: 20 }]}>Tahmin için yalnızca bu yer gönderilir. Hava: MET Norway, CC BY 4.0.</Text>}
    {saved && <View style={{ marginTop: 20 }}><Big secondary label={sure ? 'Evet, planı sil' : 'Planı sil'} onPress={() => sure ? onDelete(saved.id) : setSure(true)} /></View>}
  </FullPage>;
}
