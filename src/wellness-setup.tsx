import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { TextInput } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AVOID, AvoidId } from './avoid';
import { TimeField } from './clock';
import { itemOf } from './dishes';
import { toggleValue } from './domain';
import { Chip } from './feature-ui';
import { MEAL_ICON, iconOf } from './food-catalog';
import { FOODS, SLOTS, Slot } from './foods';
import { readMeal } from './meal-text';
import { MINUTES, Minutes, PLACES, Place, Routine, burned, freeTimes, sumRanges, validateRoutine, weekSessions } from './moves';
import { Eaten, LIKES, Table, avoidedFoods, isPlanned, merged } from './table';
import { C, T } from './theme';
import type { Body } from './welcome-data';
import { ACTIVITIES, DIETS, GOALS, Goal, SEXES, Wellness, currentWeight, mealFits, nutrition, parseNumber, rangeText, spreadOf, tr, validateWellness } from './wellness';
import { AvoidField, Check, Primary, Sheet, Tile, f, range, suggest } from './wellness-ui';

export const STEPS = ['Sen', 'Sofran', 'Zamanın'] as const;
export type Step = typeof STEPS[number];
const TITLE: Record<Step, string> = { Sen: 'Seni tanıyalım', Sofran: 'Sofranı tanıyalım', 'Zamanın': 'Zamanını tanıyalım' };
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const QUICK: Record<Slot, string[]> = {
  'Kahvaltı': ['yumurta', 'menemen', 'beyazPeynir', 'zeytin', 'beyazEkmek', 'simit', 'yulaf', 'cay'],
  'Öğle': ['kuruFasulye', 'pilav', 'tavukSis', 'donerTavuk', 'mercimekCorbasi', 'cobanSalata', 'ayran'],
  'Akşam': ['kofte', 'makarnaSoslu', 'tazeFasulyeZy', 'balikIzgara', 'bulgurPilavi', 'yogurt', 'cacik'],
  'Ara öğün': ['elma', 'muz', 'ceviz', 'tostKasarli', 'biskuvi', 'kahve'],
};
const HINT: Record<Slot, string> = { 'Kahvaltı': 'Örneğin 2 yumurta, peynir, çay', 'Öğle': 'Örneğin tavuk döner, ayran', 'Akşam': 'Örneğin köfte, pilav, cacık', 'Ara öğün': 'Örneğin elma, 5 badem' };
export const label = () => ({ marginTop: 14, fontSize: 13, color: C.green });
export function Small({ name, on, onPress, disabled }: { name: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled }} accessibilityLabel={name} disabled={disabled} onPress={onPress} style={{ flex: 1, minHeight: 46, borderRadius: T.r(14), borderWidth: 1, borderColor: on ? C.ink : C.line, backgroundColor: on ? C.ink : C.bg, alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: on ? C.white : C.muted }}>{name}</Text></Pressable>;
}
export const Week = ({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) => <View style={{ flexDirection: 'row', gap: 5 }}>{DAYS.map((name, day) => <Small key={name} name={name} on={days.includes(day)} onPress={() => onChange(toggleValue(days, day))} />)}</View>;

/** The three questions behind the programme: the person, their table, their time. With `only`, just one of them. */
export function Setup({ value, age: profileAge, body, sex: profileSex, only, onSave, onClose }: { value?: Wellness; age?: number; body?: Body; sex?: Wellness['sex']; only?: Step; onSave: (w: Omit<Wellness, 'weights' | 'days'>, kg: number) => void; onClose: () => void }) {
  const kgNow = value && currentWeight(value), saved = value?.routine;
  const [step, setStep] = useState<Step>(only ?? 'Sen'), [error, setError] = useState('');
  const [height, setHeight] = useState(value ? tr(value.height) : body ? tr(body.height) : ''), [weight, setWeight] = useState(kgNow ? tr(kgNow) : body ? tr(body.kg) : ''), [age, setAge] = useState(String(value?.age ?? profileAge ?? ''));
  const [sex, setSex] = useState<Wellness['sex']>(value?.sex ?? profileSex ?? 'Belirtmek istemiyorum'), [activity, setActivity] = useState(value?.activity ?? 1), [goal, setGoal] = useState<Goal>(value?.goal ?? 'koru');
  const [target, setTarget] = useState(value?.target ? tr(value.target) : ''), [pace, setPace] = useState(value?.pace ?? .25), [care, setCare] = useState(value?.care ?? false);
  const [diet, setDiet] = useState<Wellness['diet']>(value?.diet ?? DIETS[0]), [avoid, setAvoid] = useState<AvoidId[]>(value?.avoid ?? []);
  const [usual, setUsual] = useState<Table['usual']>(value?.table?.usual ?? {}), [texts, setTexts] = useState<Partial<Record<Slot, string>>>({}), [likes, setLikes] = useState(value?.table?.likes ?? []);
  const [workDays, setWorkDays] = useState(saved?.workDays ?? [0, 1, 2, 3, 4]), [from, setFrom] = useState(saved?.from ?? '09:00'), [to, setTo] = useState(saved?.to ?? '18:00');
  const [trainDays, setTrainDays] = useState(saved?.trainDays ?? [0, 2, 5]), [minutes, setMinutes] = useState<Minutes>(saved?.minutes ?? 20), [place, setPlace] = useState<Place>(saved?.place ?? 'Evde');
  const [picked, setPicked] = useState(saved?.workTime), [offTime, setOffTime] = useState(saved?.offTime ?? '11:00');
  const minor = parseNumber(age) < 18, plain = care || minor, aims = goal === 'ince' || goal === 'kas';
  const free = freeTimes({ from, to, minutes }), workTime = picked ?? free[free.length - 1]?.time ?? '20:00';
  const routine: Routine = { workDays, from, to, trainDays, minutes, place, workTime, offTime };
  const kg = parseNumber(weight);

  // Words still in a field are read when the person moves on, so nothing typed is lost.
  const settle = (slot: Slot, text = texts[slot] ?? '', lists = usual): Table['usual'] => { const { found } = readMeal(text); return found.length ? { ...lists, [slot]: merged([...(lists[slot] ?? []), ...found.map(({ item, grams }) => ({ id: item.id, grams }))]) } : lists; };
  function read(slot: Slot) { setUsual(settle(slot)); setTexts(all => ({ ...all, [slot]: readMeal(all[slot] ?? '').unknown.join(', ') })); }
  function finish(withRoutine: boolean) {
    const eaten = SLOTS.reduce((lists, slot) => settle(slot, texts[slot], lists), usual);
    const table: Table | undefined = Object.values(eaten).some(list => list?.length) || likes.length ? { usual: eaten, likes } : undefined;
    const next = { height: parseNumber(height), age: parseNumber(age), sex, activity, goal, target: aims && Number.isFinite(parseNumber(target)) ? parseNumber(target) : undefined, pace, diet, avoid, care, table, routine: withRoutine ? routine : undefined };
    // A new goal starts its own path; other edits keep the progress made so far.
    const same = value && value.goal === next.goal && value.target === next.target;
    onSave({ ...next, startWeight: same ? value.startWeight : kg }, kg);
  }
  function forward() {
    if (step === 'Sen') {
      const problem = validateWellness({ height: parseNumber(height), age: parseNumber(age), goal, target: aims ? parseNumber(target) : undefined, care }, kg);
      if (problem) { setError(problem); return; }
    }
    if (step === 'Zamanın') { const problem = validateRoutine(routine); if (problem) { setError(problem); return; } }
    setError('');
    if (step === 'Zamanın') finish(true);
    else if (only || plain) finish(!!saved);
    else setStep(step === 'Sen' ? 'Sofran' : 'Zamanın');
  }
  const last = only || (step === 'Sen' ? plain : step === 'Zamanın'), at = STEPS.indexOf(step);
  const footer = <View style={{ borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 22, paddingVertical: 10 }}><View style={{ width: '100%', maxWidth: 656, alignSelf: 'center', gap: 8 }}>
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 13, lineHeight: 19 }}>{error}</Text>}
    <Primary label={last ? value ? 'Kaydet' : 'Planımı hazırla' : 'Devam et'} onPress={forward} />
    {!only && step !== 'Sen' && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Later label="Geri" onPress={() => { setError(''); setStep(STEPS[at - 1]); }} />{step === 'Zamanın' && <Later label="Antrenman planı istemiyorum" onPress={() => finish(false)} />}</View>}
    {only === 'Zamanın' && saved && <Later label="Antrenman planımı kaldır" onPress={() => finish(false)} />}
  </View></View>;
  const fits = (id: string) => mealFits({ id: '', name: '', slot: 'Öğle', parts: [[id, itemOf(id).grams]] }, { diet, avoid });
  return <Sheet key={step} title={value && only === 'Sen' ? 'Bilgilerini düzenle' : TITLE[step]} onClose={onClose} footer={footer}>
    {!only && <View accessible accessibilityLabel={`Adım ${at + 1} / 3`} style={{ flexDirection: 'row', gap: 6 }}>{STEPS.map((name, index) => <View key={name} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: index <= at ? C.coral : C.line }} />)}</View>}
    {step === 'Sen' && <>
      <View style={{ flexDirection: 'row', gap: 10 }}>{([['Boy (cm)', height, setHeight, '170'], ['Kilo (kg)', weight, setWeight, '65'], ['Yaş', age, setAge, '30']] as const).map(([name, current, set, hint]) => <View key={name} style={{ flex: 1, gap: 8 }}><Text style={label()}>{name}</Text><TextInput accessibilityLabel={name} value={current} onChangeText={set} placeholder={hint} placeholderTextColor={C.rail} keyboardType="decimal-pad" maxLength={5} style={f.input} /></View>)}</View>
      <Text style={label()}>Cinsiyet · yalnızca kalori formülü için</Text><View style={f.row}>{SEXES.map(name => <Chip key={name} label={name} selected={sex === name} onPress={() => setSex(name)} />)}</View>
      <Text style={label()}>Şu anda bir haftan nasıl geçiyor?</Text><View style={f.row}>{ACTIVITIES.map((entry, index) => <Chip key={entry.label} label={entry.label} selected={activity === index} onPress={() => setActivity(index)} />)}</View>
      <Text style={label()}>Sağlık durumu</Text><Check title="Bana özel bir durum var" detail="Hamilelik, emzirme, yeme bozukluğu geçmişi, diyabet, kalp veya böbrek hastalığı gibi." done={care} onPress={() => setCare(!care)} />
      {plain ? <Text style={f.muted}>{minor ? '18 yaşından küçükler için' : 'Bu durumda'} kalori, kilo hedefi ve antrenman planı hazırlamıyoruz. Su, uyku ve hareket alışkanlıklarını takip edebilirsin.</Text> : <>
        <Text style={label()}>Nasıl bir fizik istiyorsun?</Text><View style={f.row}>{(Object.keys(GOALS) as Goal[]).map(key => <Chip key={key} label={GOALS[key]} selected={goal === key} onPress={() => { setGoal(key); setError(''); }} />)}</View>
        {aims && <><Text style={label()}>Hedef kilon (kg)</Text><TextInput accessibilityLabel="Hedef kilon" value={target} onChangeText={setTarget} keyboardType="decimal-pad" maxLength={5} style={f.input} /></>}
        {goal === 'ince' && <><Text style={label()}>Hangi tempoda?</Text><View style={f.row}><Chip label="Sakin · haftada 0,25 kg" selected={pace === .25} onPress={() => setPace(.25)} /><Chip label="Dengeli · haftada 0,5 kg" selected={pace === .5} onPress={() => setPace(.5)} /></View></>}</>}
      <Text style={f.muted}>Bilgilerin bu cihazda kalır, hiçbir yere gönderilmez.</Text></>}
    {step === 'Sofran' && <>
      <Text style={label()}>Nasıl besleniyorsun?</Text><View style={f.row}>{DIETS.map(name => <Chip key={name} label={name} selected={diet === name} onPress={() => setDiet(name)} />)}</View>
      <AvoidField values={avoid} onChange={setAvoid} />
      <Text accessibilityRole="header" style={[f.title, T.title(22), { marginTop: 18 }]}>Normal bir günde ne yersin?</Text>
      <Text style={f.muted}>Menünü alıştığın öğünlerden kuralım. Yaz veya dokun, bilmediğini boş bırak.</Text>
      {SLOTS.map(slot => <UsualMeal key={slot} slot={slot} list={usual[slot] ?? []} avoid={avoid} text={texts[slot] ?? ''} onText={text => setTexts(all => ({ ...all, [slot]: text }))} onRead={() => read(slot)} onList={list => setUsual(all => ({ ...all, [slot]: list }))} />)}
      <Text accessibilityRole="header" style={[f.title, T.title(22), { marginTop: 18 }]}>Evinde neler olur, neleri seversin?</Text>
      <Text style={f.muted}>Tarifleri önce bunlardan seçeriz. İşaretlemezsen hepsinden karışık gelir.</Text>
      {LIKES.map(([title, all]) => { const ids = all.filter(fits), every = ids.every(id => likes.includes(id)); return ids.length > 0 && <View key={title} style={{ gap: 8, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ fontSize: 13, color: C.green }}>{title}</Text><Later label={every ? 'Temizle' : 'Hepsi'} hint={title} onPress={() => setLikes(list => every ? list.filter(id => !ids.includes(id)) : [...new Set([...list, ...ids])])} /></View>
        <View style={f.row}>{ids.map(id => <Chip key={id} label={FOODS[id].name.replace(/ \(.*?\)/, '')} selected={likes.includes(id)} onPress={() => setLikes(list => toggleValue(list, id))} />)}</View></View>; })}</>}
    {step === 'Zamanın' && <>
      <Text style={f.muted}>Kısa antrenmanları boş saatlerine yerleştirelim.</Text>
      <Text style={label()}>Hangi günler işte veya okuldasın?</Text><Week days={workDays} onChange={setWorkDays} />
      {workDays.length > 0 && <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><TimeField label="Başlangıç" value={from} onChange={setFrom} /></View><View style={{ flex: 1 }}><TimeField label="Bitiş" value={to} onChange={setTo} /></View></View>}
      <Text style={label()}>Bir antrenmana ne kadar ayırırsın?</Text><View style={{ flexDirection: 'row', gap: 5 }}>{MINUTES.map(value => <Small key={value} name={`${value} dk`} on={minutes === value} onPress={() => setMinutes(value)} />)}</View>
      <Text style={label()}>Nerede?</Text><View style={f.row}>{PLACES.map(name => <Chip key={name} label={name} selected={place === name} onPress={() => setPlace(name)} />)}</View>
      <Text style={label()}>Hangi günler antrenman yapalım?</Text><Week days={trainDays} onChange={setTrainDays} />
      {trainDays.some(day => workDays.includes(day)) && <><Text style={label()}>İş günlerinde ne zaman?</Text>
        {free.length > 0 && <View style={f.row}>{free.map(option => <Chip key={option.label} label={`${option.label} · ${option.time}`} selected={workTime === option.time} onPress={() => setPicked(option.time)} />)}</View>}
        <TimeField label="Başka bir saat" value={workTime} onChange={setPicked} /></>}
      {trainDays.some(day => !workDays.includes(day)) && <TimeField label="Boş günlerde ne zaman?" value={offTime} onChange={setOffTime} />}
      {!validateRoutine(routine) && Number.isFinite(kg) && <View style={[f.panel, { flexDirection: 'row', alignItems: 'center' }]}><Tile icon="run" /><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>Haftada {trainDays.length} gün, toplam {trainDays.length * minutes} dakika</Text><Text style={f.muted}>Dinlenmeye göre fazladan yaklaşık {rangeText(sumRanges(weekSessions(goal, routine).flatMap(session => session ? [burned(session, kg)] : [])))} kcal</Text></View></View>}
      <Text style={f.muted}>Uzun süredir spor yapmadıysan, ilaç kullanıyorsan veya bir ağrın varsa başlamadan önce doktoruna danış.</Text></>}
  </Sheet>;
}

function Later({ label: text, hint, onPress }: { label: string; hint?: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={hint ? `${hint}: ${text}` : text} onPress={onPress} hitSlop={8} style={{ minHeight: 34, justifyContent: 'center' }}><Text style={{ color: C.coral, fontSize: 14, fontWeight: '600' }}>{text}</Text></Pressable>;
}
function UsualMeal({ slot, list, avoid, text, onText, onRead, onList }: { slot: Slot; list: Eaten[]; avoid: AvoidId[]; text: string; onText: (text: string) => void; onRead: () => void; onList: (list: Eaten[]) => void }) {
  const parts = list.map(({ id, grams }) => ({ food: id, grams })), unknown = readMeal(text).unknown, word = unknown[unknown.length - 1] ?? '', ideas = suggest(word);
  const add = (id: string) => onList(merged([...list, { id, grams: itemOf(id).grams }]));
  const clash = [...new Set(list.flatMap(({ id }) => avoidedFoods(id, avoid)))], extra = list.some(({ id }) => !isPlanned(id));
  return <View style={[f.panel, { marginVertical: 4, padding: 16, gap: 10 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tile icon={MEAL_ICON[slot]} /><Text style={[f.text, { flex: 1, fontSize: 16, fontWeight: '600' }]}>{slot}</Text>{parts.length > 0 && <Text style={f.muted}>{range(nutrition(parts).kcal, spreadOf(parts))}</Text>}</View>
    {list.map(({ id, grams }, index) => { const { name, piece } = itemOf(id), food = FOODS[id]; return <View key={`${id}-${index}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tile icon={iconOf(id)} /><Text style={[f.text, { flex: 1 }]}>{name}</Text><Text style={f.muted}>{food?.unit ? `${tr(grams / food.portion)} ${food.unit}` : piece ? `${tr(Math.round(grams / piece * 2) / 2)} adet` : `${tr(grams, 0)} g`}</Text><Pressable accessibilityRole="button" accessibilityLabel={`${name} yiyeceğini çıkar`} onPress={() => onList(list.filter((_, other) => other !== index))} hitSlop={6} style={{ width: 32, height: 38, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={18} color={C.muted} /></Pressable></View>; })}
    <TextInput accessibilityLabel={`${slot} için yediklerin`} value={text} onChangeText={onText} onEndEditing={onRead} onBlur={onRead} placeholder={HINT[slot]} placeholderTextColor={C.muted} returnKeyType="done" maxLength={200} style={f.input} />
    {ideas.length > 0 && <View style={f.row}>{ideas.map(item => <Chip key={item.id} label={item.name} onPress={() => { onRead(); onList(merged([...list, ...readMeal(text).found.map(({ item: known, grams }) => ({ id: known.id, grams })), { id: item.id, grams: item.grams }])); onText(unknown.slice(0, -1).join(', ')); }} />)}</View>}
    {!ideas.length && unknown.length > 0 && <Text style={{ color: C.warningText, fontSize: 13, lineHeight: 19 }}>Tanımadım: {unknown.join(', ')}</Text>}
    {!text && <View style={f.row}>{QUICK[slot].filter(id => !list.some(entry => entry.id === id) && !avoidedFoods(id, avoid).length).slice(0, 6).map(id => <Chip key={id} label={`+ ${itemOf(id).name.replace(/ \(.*?\)/, '')}`} onPress={() => add(id)} />)}</View>}
    {clash.length > 0 && <Text style={{ color: C.warningText, fontSize: 13, lineHeight: 19 }}>Yiyemediklerin arasında, menüye koymayız: {clash.map(id => AVOID[id].label).join(', ')}</Text>}
    {extra && <Text style={f.muted}>Tatlı, cips, gazlı içecek ve alkolü menüye koymayız. Yediğinde Bugün bölümünden ekleyebilirsin.</Text>}
  </View>;
}
