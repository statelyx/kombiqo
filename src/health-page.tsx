import React, { useEffect, useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TimeField } from './clock';
import { Action, Chip } from './feature-ui';
import type { FoodIcon } from './food-catalog';
import { Dose, Draft, FOODS, Health, KINDS, MAX_COURSE, MAX_DATES, MAX_ITEMS, MAX_TIMES, Medicine, courseEnd, daysLeft, detailText, dosesOn, emptyHealth, firstDose, isOver, lastDose, removeMedicine, saveMedicine, scheduleText, spreadDays, stamp, startTimes, toggleDose, validateDraft } from './health';
import { Big, BottomSheet } from './page-ui';
import { prettyDate } from './day-date';
import { dayLabel, dayName } from './place-sheet';
import { RemindersOff } from './reminders-off';
import { remindersAvailable, requestReminderPermission } from './reminders';
import { C, T } from './theme';
import { MonthGrid } from './when';
import { weekFrom, weekday } from './wellness';
import { Small, Week, label } from './wellness-setup';
import { Primary, Sheet, Tile, f } from './wellness-ui';

const ICON: Record<Medicine['kind'], FoodIcon> = { 'İlaç': 'pill', Vitamin: 'white-balance-sunny', Takviye: 'leaf' };
// Names only: what someone takes, and how much of it, is for them and their doctor to say.
const COMMON: [string, Medicine['kind']][] = [['D vitamini', 'Vitamin'], ['B12 vitamini', 'Vitamin'], ['C vitamini', 'Vitamin'], ['Multivitamin', 'Vitamin'], ['Demir', 'Takviye'], ['Magnezyum', 'Takviye'], ['Omega 3', 'Takviye']];
/** "Pazartesi, 28 Aralık 09:00" */
const moment = (at: string, today: string) => `${dayLabel(at.slice(0, 10), today)} ${at.slice(11)}`;
type Confirm = { title: string; body: string; label: string; action: () => void };
type Props = { value?: Health; /** Last dose with a reminder, when the phone could not hold them all. */ until?: string; onChange: (change: (previous: Health) => Health | undefined) => void; onSync: () => void; onConfirm: (confirm: Confirm) => void; onNotice: (text: string) => void };

/** Medicines and vitamins: today's doses, the days ahead, and the plan behind them. */
export function HealthPage({ value = emptyHealth(), until, onChange, onSync, onConfirm, onNotice }: Props) {
  const [editing, setEditing] = useState<Medicine | 'new'>(), /** A new answer from the phone checks the warning again. */ [asked, setAsked] = useState(0), [picked, setPicked] = useState<string>(), [, tick] = useState(0);
  // "Its time has passed" must come true while the page stays open.
  useEffect(() => { const timer = setInterval(() => tick(count => count + 1), 30000); return () => clearInterval(timer); }, []);
  const now = stamp(), today = now.slice(0, 10), week = weekFrom(today).map(date => ({ date, doses: dosesOn(value, date) })), shown = week.some(day => day.date === picked) ? picked! : today, doses = week.find(day => day.date === shown)!.doses, done = doses.filter(dose => dose.taken).length;
  async function allow() {
    const granted = await requestReminderPermission().catch(() => false);
    setAsked(count => count + 1);
    if (granted) onSync(); else onNotice('Bildirim izni verilmedi. Programın kaydedildi ama telefonun hatırlatmaz.');
  }
  function save(draft: Draft) {
    onChange(previous => saveMedicine(previous, draft, stamp()));
    setEditing(undefined);
    if (draft.remind && remindersAvailable) void allow();
  }
  // The form is a page of its own; it has to be gone before the question can open.
  const remove = (item: Medicine) => { setEditing(undefined); setTimeout(() => onConfirm({ title: `${item.name} silinsin mi?`, label: 'Sil', body: 'Programdan ve hatırlatmalardan çıkarılır. İlacını bırakmadan önce doktoruna danış.', action: () => onChange(previous => removeMedicine(previous, item.id)) }), 420); };
  const form = editing && <MedicineForm item={editing === 'new' ? undefined : editing} others={value.items} onClose={() => setEditing(undefined)} onSave={save} onRemove={remove} />;
  const note = <View style={f.panel}><Text style={f.muted}>Kombiqo ilaç, doz veya sıklık önermez; yalnızca senin yazdığını günlere yerleştirir. Doktorunun söylediğini veya prospektüste yazanı gir. Bir dozu kaçırırsan telafi için çift doz alma; ne yapacağını prospektüsten oku ya da eczacına sor.</Text>
    <Text style={f.muted}>Kayıtların bu cihazda kalır, hiçbir yere gönderilmez.</Text>
    {value.items.length > 0 && <Action label="İlaç ve vitamin kayıtlarımı sil" onPress={() => onConfirm({ title: 'Bu kayıtlar silinsin mi?', label: 'Kalıcı olarak sil', body: 'İlaç ve vitamin programın, işaretlediğin dozlar ve hatırlatmaları silinecek. Bu işlem geri alınamaz.', action: () => onChange(() => undefined) })} />}</View>;
  if (!value.items.length) return <>
    <View style={[f.panel, { backgroundColor: C.warmPanel, borderRadius: T.r(25), marginTop: 22 }]}>
      <Text style={[f.title, T.title(30)]}>{'Ne alıyorsun, ne sıklıkla?\nGünlerini biz yerleştirelim.'}</Text>
      {([['medkit-outline', 'İlaçların, vitaminlerin ve takviyelerin tek listede'], ['calendar-outline', '“Haftada 2” de, günleri dağıtalım; ya da tarihini kendin seç'], ['notifications-outline', 'Saati gelince telefonun hatırlatsın']] as const).map(([icon, text]) => <View key={text} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Ionicons name={icon} size={20} color={C.coral} /><Text style={[f.text, { flex: 1 }]}>{text}</Text></View>)}
      <Primary label="İlaç veya vitamin ekle" onPress={() => setEditing('new')} />
    </View>{note}{form}</>;
  return <>
    {value.items.some(item => item.remind && !isOver(item, now)) && <RemindersOff key={asked} text="Bildirimler kapalı, telefonun ilaçlarını hatırlatamaz." onNotice={onNotice} />}
    <View style={f.panel}>
      <View style={{ flexDirection: 'row', gap: 5 }}>{week.map(({ date, doses }) => { const on = date === shown; return <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${dayLabel(date, today)}, ${doses.length ? `${doses.length} doz` : 'doz yok'}`} onPress={() => setPicked(date)} style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: T.r(14), backgroundColor: on ? C.ink : C.bg }}>
        <Text style={{ fontSize: 12, color: on ? C.white : C.muted }}>{dayName(date)}</Text><Text style={{ ...T.title(19), color: on ? C.white : C.ink }}>{Number(date.slice(8))}</Text><View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: doses.length ? on ? C.white : C.coral : 'transparent' }} />
      </Pressable>; })}</View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}><Text style={[f.title, { flex: 1 }]}>{dayLabel(shown, today)}</Text>{doses.length > 0 && <Text style={f.muted}>{shown === today ? `${done} / ${doses.length} alındı` : `${doses.length} doz`}</Text>}</View>
      {doses.map(dose => <DoseRow key={dose.key} dose={dose} late={!dose.taken && `${shown}T${dose.time}` < now} onPress={shown === today ? () => onChange(previous => toggleDose(previous, today, dose.key)) : undefined} />)}
      {!doses.length && <Text style={f.text}>{shown === today ? 'Bugün alman gereken bir şey yok.' : 'Bu gün alman gereken bir şey yok.'}</Text>}
    </View>
    <View style={f.panel}><Text style={f.title}>Programım</Text>
      {value.items.map(item => { const over = isOver(item, now), last = lastDose(item), detail = detailText(item); return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, ${over ? 'süresi bitti' : scheduleText(item)}. Düzenle`} onPress={() => setEditing(item)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, opacity: pressed ? .6 : 1 })}>
        <Tile icon={ICON[item.kind]} large /><View style={{ flex: 1 }}><Text style={[f.text, { fontSize: 15, fontWeight: '600' }]}>{item.name}</Text><Text style={f.muted}>{over ? 'Süresi bitti' : scheduleText(item)}</Text>{!!detail && <Text style={f.muted}>{detail}</Text>}{!over && last && <Text style={f.muted}>Son doz: {moment(last, today)}</Text>}</View>
        {remindersAvailable && !over && !item.remind && <Ionicons name="notifications-off-outline" size={17} color={C.muted} accessibilityLabel="Hatırlatma kapalı" />}<Ionicons name="chevron-forward" size={17} color={C.muted} /></Pressable>; })}
      {value.items.length < MAX_ITEMS && <Primary label="İlaç veya vitamin ekle" onPress={() => setEditing('new')} />}
      {!!until && <Text style={[f.muted, { color: C.warningText }]}>Telefonun aynı anda sınırlı sayıda hatırlatma tutar. Süreli ilaçların {until > now ? `${moment(until, today)} dozuna kadar kuruldu` : 'için yer kalmadı'}; uygulamayı açtıkça yenileri eklenir.</Text>}
    </View>{note}{form}
  </>;
}
function DoseRow({ dose, late, onPress }: { dose: Dose; late: boolean; /** Only today's doses can be ticked. */ onPress?: () => void }) {
  const detail = detailText(dose.item), state = dose.taken ? 'Aldın' : late ? 'Saati geçti' : '';
  return <Pressable accessibilityRole={onPress ? 'checkbox' : 'text'} accessibilityState={onPress && { checked: dose.taken }} disabled={!onPress} accessibilityLabel={[dose.time, dose.item.name, detail, state].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: 1, borderColor: C.line, paddingTop: 10, opacity: pressed ? .6 : 1 })}>
    <Text style={{ ...T.title(20), width: 58, color: dose.taken ? C.muted : C.ink }}>{dose.time}</Text>
    <View style={{ flex: 1 }}><Text style={[f.text, { fontSize: 15, fontWeight: '600', color: dose.taken ? C.muted : C.ink }]}>{dose.item.name}</Text>{!!(detail || state) && <Text style={f.muted}>{detail}{detail && state ? ' · ' : ''}<Text style={late ? { color: C.warningText } : undefined}>{state}</Text></Text>}</View>
    {onPress && <Ionicons name={dose.taken ? 'checkmark-circle' : 'ellipse-outline'} size={29} color={dose.taken ? C.green : C.rail} />}
  </Pressable>;
}

function MedicineForm({ item, others, onClose, onSave, onRemove }: { item?: Medicine; others: Medicine[]; onClose: () => void; onSave: (draft: Draft) => void; onRemove: (item: Medicine) => void }) {
  const [now] = useState(stamp), today = now.slice(0, 10), left = item && !item.dates && !isOver(item, now) ? daysLeft(item, now) : undefined;
  const [name, setName] = useState(item?.name ?? ''), [kind, setKind] = useState<Medicine['kind']>(item?.kind ?? 'Vitamin'), [amount, setAmount] = useState(item?.amount ?? ''), [food, setFood] = useState<Medicine['food']>(item?.food ?? 'Fark etmez');
  const [days, setDays] = useState(item?.days ?? [0, 1, 2, 3, 4, 5, 6]), [times, setTimes] = useState(item?.times ?? startTimes(1));
  const [dated, setDated] = useState(!!item?.dates), [dates, setDates] = useState(item?.dates ?? []), [calendar, setCalendar] = useState(false);
  const [limited, setLimited] = useState(!!item?.end && !item.dates), [length, setLength] = useState(String(left ?? 7)), [remind, setRemind] = useState(item?.remind ?? true), [error, setError] = useState('');
  const draft: Draft = { id: item?.id ?? `ilac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name, kind, amount, food, days, times, remind, dates: dated ? dates : undefined, course: limited && !dated ? /^\d+$/.test(length.trim()) ? Number(length) : NaN : undefined };
  // The first of the spread days is today while there is still a dose to take, otherwise tomorrow.
  const pickCount = (count: number) => { setDays(spreadDays(count, (weekday(today) + (times.some(time => `${today}T${time}` >= now) ? 0 : 1)) % 7)); setError(''); };
  const first = dated || days.length ? firstDose({ days, times, dates: draft.dates }, now) : undefined;
  // An unchanged course keeps the end it has; only a new one is counted from its first dose.
  const end = limited && !dated && first && draft.course! >= 1 && draft.course! <= MAX_COURSE ? item?.end && draft.course === left && item.days.join() === [...days].sort().join() && item.times.join() === [...times].sort().join() ? item.end : courseEnd(first, draft.course!) : undefined;
  const last = end && lastDose({ ...draft, days, times, start: now, end });
  function submit() { const problem = validateDraft(draft, others); if (problem) setError(problem); else onSave(draft); }
  const footer = <View style={{ borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg, paddingHorizontal: 22, paddingVertical: 10 }}><View style={{ width: '100%', maxWidth: 656, alignSelf: 'center', gap: 8 }}>{!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 13 }}>{error}</Text>}<Primary label={item ? 'Değişiklikleri kaydet' : 'Programa ekle'} onPress={submit} /></View></View>;
  return <Sheet title={item ? 'Programı düzenle' : 'Ne alıyorsun?'} onClose={onClose} footer={footer}>
    <TextInput accessibilityLabel="İlacın veya vitaminin adı" value={name} onChangeText={text => { setName(text); setError(''); }} placeholder="Adı, örneğin D vitamini" placeholderTextColor={C.muted} returnKeyType="done" maxLength={60} style={f.input} />
    {!item && !name && <View style={f.row}>{COMMON.filter(([entry]) => !others.some(other => other.name === entry)).map(([entry, type]) => <Chip key={entry} label={entry} onPress={() => { setName(entry); setKind(type); setError(''); }} />)}</View>}
    <View style={{ flexDirection: 'row', gap: 5 }}>{KINDS.map(entry => <Small key={entry} name={entry} on={kind === entry} onPress={() => setKind(entry)} />)}</View>
    <Text style={label()}>Ne zaman alacaksın?</Text><View style={f.row}><Chip label="Her hafta" selected={!dated} onPress={() => { setDated(false); setError(''); }} /><Chip label="Belirli tarihlerde" selected={dated} onPress={() => { setDated(true); setError(''); if (!dates.length) setCalendar(true); }} /></View>
    {dated ? <>
      {dates.length > 0 && <View style={f.row}>{[...dates].sort().map(date => <Pressable key={date} accessibilityRole="button" accessibilityLabel={`${prettyDate(date)} tarihini çıkar`} onPress={() => { setDates(all => all.filter(entry => entry !== date)); setError(''); }} style={[f.chip, f.chipSelected, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Text style={[f.chipText, f.chipTextSelected]}>{prettyDate(date)}</Text><Ionicons name="close" size={14} color={C.white} /></Pressable>)}</View>}
      <Action label={dates.length ? 'Tarihleri düzenle' : 'Takvimden tarih seç'} onPress={() => setCalendar(true)} />
      {calendar && <BottomSheet title="Hangi tarihlerde?" note="Birden çok gün seçebilirsin." onClose={() => setCalendar(false)}><MonthGrid value={[...dates].sort().find(date => date >= today) ?? today} picked={dates} onPick={date => { setDates(all => all.includes(date) ? all.filter(entry => entry !== date) : all.length < MAX_DATES ? [...all, date] : all); setError(''); }} /><Big label={dates.length ? `Tamam · ${dates.length} tarih` : 'Tamam'} icon="checkmark" onPress={() => setCalendar(false)} /></BottomSheet>}
    </> : <>
    <Text style={label()}>Haftada kaç gün?</Text>
    <View style={{ flexDirection: 'row', gap: 5 }}>{[1, 2, 3, 4, 5, 6].map(count => <Small key={count} name={String(count)} on={days.length === count} onPress={() => pickCount(count)} />)}<View style={{ flex: 2.1 }}><Small name="Her gün" on={days.length === 7} onPress={() => pickCount(7)} /></View></View>
    <Text style={label()}>Hangi günler? · dokunarak değiştirebilirsin</Text><Week days={days} onChange={next => { setDays(next); setError(''); }} /></>}
    <Text style={label()}>Günde kaç kez?</Text>
    <View style={{ flexDirection: 'row', gap: 5 }}>{Array.from({ length: MAX_TIMES }, (_, index) => index + 1).map(count => <Small key={count} name={String(count)} on={times.length === count} onPress={() => { if (count !== times.length) setTimes(startTimes(count)); setError(''); }} />)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10 }}>{times.map((time, index) => <View key={index} style={{ width: '47%', flexGrow: 1 }}><TimeField label={times.length > 1 ? `${index + 1}. saat` : 'Saat'} value={time} onChange={next => { setTimes(all => all.map((entry, at) => at === index ? next : entry)); setError(''); }} /></View>)}</View>
    {times.length > 1 && <Text style={f.muted}>Bu saatler yalnızca başlangıç için. Reçetende veya prospektüste yazana göre değiştir.</Text>}
    {!dated && <><Text style={label()}>Ne kadar sürecek?</Text><View style={f.row}><Chip label="Sürekli" selected={!limited} onPress={() => { setLimited(false); setError(''); }} /><Chip label="Belirli bir süre" selected={limited} onPress={() => setLimited(true)} /></View>
    {limited && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><TextInput accessibilityLabel={left ? 'Kaç gün daha' : 'Kaç gün'} value={length} onChangeText={text => { setLength(text); setError(''); }} keyboardType="number-pad" maxLength={3} style={[f.input, { width: 84, textAlign: 'center' }]} /><Text style={f.text}>{left ? 'gün daha' : 'gün'}</Text></View>}</>}
    <Text style={label()}>Bir seferde ne kadar? · isteğe bağlı</Text><TextInput accessibilityLabel="Bir seferde ne kadar" value={amount} onChangeText={setAmount} placeholder="Reçetende yazan, örneğin 1 tablet" placeholderTextColor={C.muted} returnKeyType="done" maxLength={40} style={f.input} />
    <View style={{ flexDirection: 'row', gap: 5 }}>{FOODS.map(entry => <Small key={entry} name={entry} on={food === entry} onPress={() => setFood(entry)} />)}</View>
    {remindersAvailable && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 6 }}><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>Saati gelince hatırlat</Text><Text style={f.muted}>Bildirimde adı görünür.</Text></View><Switch accessibilityLabel="Saati gelince hatırlat" value={remind} onValueChange={setRemind} trackColor={{ true: C.track }} /></View>}
    {first && <View style={[f.panel, { flexDirection: 'row', alignItems: 'center' }]}><Tile icon={ICON[kind]} large /><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>{scheduleText({ days: [...days].sort(), times: [...times].sort(), dates: draft.dates && [...dates].sort() })}</Text><Text style={f.muted}>Sıradaki doz: {moment(first, today)}</Text>{!!last && <Text style={f.muted}>Son doz: {moment(last, today)}</Text>}</View></View>}
    {item && <Action label="Programdan çıkar" onPress={() => onRemove(item)} />}
  </Sheet>;
}
