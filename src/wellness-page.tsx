import React, { useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { TextInput } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { AVOID, AvoidId, avoidedIn } from './avoid';
import { prettyDate } from './day-date';
import { turkeyDate } from './day-planner';
import { toggleValue } from './domain';
import { Action, Chip } from './feature-ui';
import { Item, itemOf } from './dishes';
import { PageHead, Segments } from './page-ui';
import { MEAL_ICON, iconOf } from './food-catalog';
import { FOODS } from './foods';
import { estimate, readMeal } from './meal-text';
import { Session, burned } from './moves';
import { C, T } from './theme';
import { ACTIVITIES, Entry, GOALS, PlannedMeal, WATER_GLASSES, WORKOUTS, Wellness, amount, bmi, canSwap, currentWeight, dayLog, dayMenu, editDay, emptySlots, guided, habits, isEaten, logWeight, milestones, movesCounted, parseNumber, rangeText, sessions, swapMeal, targets, toggleMeal, total, tr, usualDay, weekBurn, weekFrom, weekProgress, weekday, weeksTo, workoutOn } from './wellness';
import type { Body } from './welcome-data';
import { Setup, Step } from './wellness-setup';
import { CATALOG, Check, Primary, Round, Sheet, Tile, entryId, f, kcalText, range, suggest } from './wellness-ui';

const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const VIEWS = ['Bugün', 'Menüm', 'Hedefim', 'Sağlık'] as const;
// Medicines need no calorie plan, so they are there before one is made and when none is offered.
const SHORT_VIEWS = ['Bugün', 'Sağlık'] as const;
export type WellnessView = typeof VIEWS[number];
const SOURCES: [string, string][] = [
  ['Mifflin ve ark. 1990, dinlenme enerjisi formülü', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
  ['Dünya Sağlık Örgütü, fiziksel aktivite önerileri', 'https://www.who.int/news-room/fact-sheets/detail/physical-activity'],
  ['2024 Fiziksel Aktivite Özeti (Compendium), hareketlerin enerji karşılığı', 'https://pacompendium.com/'],
  ['Careau ve ark. 2021, eklenen hareketin ne kadarı telafi ediliyor', 'https://pubmed.ncbi.nlm.nih.gov/34453886/'],
  ['ABD Tarım Bakanlığı, besin değerleri (FoodData Central)', 'https://fdc.nal.usda.gov/'],
];
const shortDate = (date: string) => prettyDate(date).replace(/ \d{4}$/, '');
type Confirm = { title: string; body: string; label: string; action: () => void };
type Props = { view: WellnessView; onView: (view: WellnessView) => void; value?: Wellness; age?: number; /** Told at the welcome, so the plan does not ask again. */ body?: Body; sex?: Wellness['sex']; onChange: (change: (previous?: Wellness) => Wellness | undefined) => void; onConfirm: (confirm: Confirm) => void; onNotice: (text: string) => void; sport?: React.ReactNode; onSportOutfit: () => void; /** The medicine plan, kept apart from the calorie records. */ health: React.ReactNode };

export function WellnessPage({ view, onView, sport, health, value, age, body, sex, onChange, onConfirm, onNotice, onSportOutfit }: Props) {
  const [editing, setEditing] = useState<Step | 'hepsi'>();
  const today = turkeyDate();
  const update = (change: (w: Wellness) => Wellness) => onChange(previous => previous && change(previous));
  const setup = editing && <Setup value={value} age={age} body={body} sex={sex} only={editing === 'hepsi' ? undefined : editing} onClose={() => setEditing(undefined)} onSave={(next, kg) => { onChange(previous => { const w = { ...next, weights: previous?.weights ?? [], days: previous?.days ?? {} }; return previous && currentWeight(previous) === kg ? w : logWeight(w, today, kg); }); setEditing(undefined); }} />;
  if (view === 'Sağlık') return <>
    <Heading title="Dengem" body="İlaçların ve vitaminlerin, günü gününe." />
    <Segments options={value && guided(value) ? VIEWS : SHORT_VIEWS} value={view} onChange={onView} />
    {health}
  </>;
  if (!value) return <>
    <Heading title="Dengem" body="Üstündeki kadar, kendini nasıl hissettiğin de önemli." />
    <Segments options={SHORT_VIEWS} value="Bugün" onChange={onView} />
    <View style={[f.panel, { backgroundColor: C.warmPanel, borderRadius: T.r(25), marginTop: 22 }]}>
      <Text style={[f.title, T.title(30)]}>{'Boyun, kilon, hedefin.\nGerisini birlikte planlayalım.'}</Text>
      {([['flame-outline', 'Günlük kalori ihtiyacın'], ['restaurant-outline', 'Alıştığın öğünlerden kurulan haftalık menü'], ['time-outline', 'Boş saatlerine sığan kısa antrenmanlar'], ['flag-outline', 'Hedefine yaklaşık ne kadar sürede ulaşacağın']] as const).map(([icon, label]) => <View key={label} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Ionicons name={icon} size={20} color={C.coral} /><Text style={[f.text, { flex: 1 }]}>{label}</Text></View>)}
      <Primary label="Planımı oluştur" onPress={() => setEditing('hepsi')} />
      <Text style={f.muted}>Bilgilerin bu cihazda kalır, hiçbir yere gönderilmez.</Text>
    </View>{setup}</>;
  const full = guided(value);
  return <>
    <Heading title="Dengem" body={full ? `Hedefin: ${GOALS[value.goal].toLocaleLowerCase('tr')}${value.target ? ` · ${tr(value.target)} kg` : ''}` : 'Küçük alışkanlıklar, iyi günler.'} />
    <Segments options={full ? VIEWS : SHORT_VIEWS} value={full ? view : 'Bugün'} onChange={onView} />
    {!full && <View style={f.panel}><Text style={f.text}>{value.age < 18 ? '18 yaşından küçükler için kalori veya kilo hedefi hazırlamıyoruz. Beslenmenle ilgili soruların için bir doktora veya diyetisyene danış.' : 'Bu dönemde kalori ve kilo hedefini doktorun veya diyetisyeninle belirlemen gerekir. Burada günlük alışkanlıklarını takip edebilirsin.'}</Text><Action label="Bilgilerimi düzenle" onPress={() => setEditing('hepsi')} /></View>}
    {(!full || view === 'Bugün') && <Today w={value} date={today} full={full} update={update} sport={sport} onSportOutfit={onSportOutfit} />}
    {full && view === 'Menüm' && <Program w={value} today={today} update={update} onEdit={setEditing} onNotice={onNotice} />}
    {full && view === 'Hedefim' && <GoalView w={value} today={today} update={update} onEdit={setEditing} onNotice={onNotice} />}
    <View style={f.panel}><Text style={f.muted}>{full ? 'Hesaplar sağlıklı yetişkinler için yaklaşık değerlerdir ve tıbbi tavsiye değildir. ' : ''}Beslenmende büyük bir değişiklik yapmadan önce doktoruna veya bir diyetisyene danış.</Text>
      {full && <Text style={f.muted}>Tek tek besinlerin değerleri ABD Tarım Bakanlığı listesindendir. Türk yemekleri bu değerlerle, tipik bir tarifin malzemelerinden hesaplanır; ölçülmüş değer değil, tahmindir.</Text>}
      {full && SOURCES.map(([label, url]) => <Text key={url} accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => onNotice('Sayfa açılamadı. İnternet bağlantını kontrol et.')); }} style={[f.muted, { color: C.green, textDecorationLine: 'underline', paddingVertical: 4 }]}>{label}</Text>)}
      <Action label="Kilo ve beslenme kayıtlarımı sil" onPress={() => onConfirm({ title: 'Bu kayıtlar silinsin mi?', label: 'Kalıcı olarak sil', body: 'Boyun, kilo geçmişin, hedefin, beslenme kayıtların ve antrenman planın silinecek. Gardırobun etkilenmez. Bu işlem geri alınamaz.', action: () => { onChange(() => undefined); onView('Bugün'); } })} /></View>
    {setup}
  </>;
}

function Heading({ title, body }: { title: string; body: string }) {
  return <><PageHead title={title} /><Text style={{ color: C.muted, fontSize: 14, lineHeight: 22 }}>{body}</Text></>;
}
function Bar({ label, value, goal }: { label: string; value: number; goal: number }) {
  return <View accessible accessibilityLabel={`${label}: ${Math.round(value)} gram, hedef ${goal} gram`} style={{ gap: 5 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}><Text style={f.muted}>{label}</Text><Text style={f.muted}>{Math.round(value)} / {goal} g</Text></View><View style={{ height: 5, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}><View style={{ height: 5, borderRadius: 3, width: `${Math.min(100, value / goal * 100)}%`, backgroundColor: C.green }} /></View></View>;
}
function Ring({ eaten, goal }: { eaten: number; goal: number }) {
  const size = 132, stroke = 10, radius = (size - stroke) / 2, length = 2 * Math.PI * radius, left = goal - eaten;
  return <View accessible accessibilityLabel={`${kcalText(eaten)} kalori alındı, günlük hedef ${kcalText(goal)}`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={{ position: 'absolute' }}><Circle cx={size / 2} cy={size / 2} r={radius} stroke={C.line} strokeWidth={stroke} fill="none" />{eaten > 0 && <Circle cx={size / 2} cy={size / 2} r={radius} stroke={C.coral} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={`${length} ${length}`} strokeDashoffset={length * (1 - Math.min(1, eaten / goal))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}</Svg>
    <Text style={{ ...T.title(29), color: C.ink }}>{kcalText(Math.abs(left))}</Text><Text style={f.muted}>{left >= 0 ? 'kcal kaldı' : 'kcal üzerinde'}</Text>
  </View>;
}
function Today({ w, date, full, update, sport, onSportOutfit }: { sport?: React.ReactNode; w: Wellness; date: string; full: boolean; update: (change: (w: Wellness) => Wellness) => void; onSportOutfit: () => void }) {
  const [adding, setAdding] = useState(false);
  const day = dayLog(w, date), eaten = total(day.entries), spread = day.entries.reduce((sum, entry) => sum + (entry.spread ?? 0), 0), goal = full ? targets(w) : undefined;
  const setWater = (water: number) => update(v => editDay(v, date, d => ({ ...d, water })));
  return <>
    {goal && <View style={f.panel}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}><Ring eaten={eaten.kcal} goal={goal.kcal} /><View style={{ flex: 1, gap: 12 }}><Bar label="Protein" value={eaten.protein} goal={goal.protein} /><Bar label="Karbonhidrat" value={eaten.carbs} goal={goal.carbs} /><Bar label="Yağ" value={eaten.fat} goal={goal.fat} /></View></View>
      <Text style={f.muted}>Hedef {kcalText(goal.kcal)} kcal · alınan {spread ? 'yaklaşık ' : ''}{kcalText(eaten.kcal)}{spread ? ` (±${kcalText(Math.round(spread / 10) * 10)})` : ''}</Text>
      <Primary label="Yediğimi ekle" onPress={() => setAdding(true)} />
      {day.entries.map(entry => <View key={entry.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: C.line, paddingTop: 8 }}><Tile icon={entry.meal ? MEAL_ICON[entry.meal] : iconOf(readMeal(entry.name).found[0]?.item.id)} /><Text style={[f.text, { flex: 1 }]}>{entry.name}</Text><Text style={f.muted}>{entry.spread ? '~' : ''}{kcalText(entry.kcal)} kcal</Text><Pressable accessibilityRole="button" accessibilityLabel={`${entry.name} kaydını sil`} onPress={() => update(v => editDay(v, date, d => ({ ...d, entries: d.entries.filter(item => item.id !== entry.id) })))} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={18} color={C.muted} /></Pressable></View>)}
    </View>}
    <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}><Text style={f.title}>Su</Text><Text style={f.muted}>{day.water} / {WATER_GLASSES} bardak</Text></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{Array.from({ length: WATER_GLASSES }, (_, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={`${index + 1} bardak su`} accessibilityState={{ selected: index < day.water }} onPress={() => setWater(day.water === index + 1 ? index : index + 1)} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={index < day.water ? 'water' : 'water-outline'} size={26} color={index < day.water ? C.green : C.rail} /></Pressable>)}</View></View>
    <View style={f.panel}><Text style={f.title}>Bugünün adımları</Text>
      {habits(w, date).filter(habit => habit.id !== 'hareket' || !goal || !workoutOn(w, date).session).map(habit => <Check key={habit.id} title={habit.title} detail={habit.detail} done={day.habits.includes(habit.id)} onPress={() => update(v => editDay(v, date, d => ({ ...d, habits: toggleValue(d.habits, habit.id) })))} />)}
      <Text style={f.muted}>Son 7 günde {weekProgress(w, date)} adım tamamladın.</Text>
    </View>
    {goal && workoutOn(w, date).session && <SessionCard session={workoutOn(w, date).session!} kg={currentWeight(w)} done={day.habits.includes('hareket')} onDone={() => update(v => editDay(v, date, d => ({ ...d, habits: toggleValue(d.habits, 'hareket') })))} />}
    {full && !workoutOn(w, date).rest && <Pressable accessibilityRole="button" accessibilityLabel="Spor kombinimi göster" onPress={onSportOutfit} style={[f.panel, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>{sport && <View pointerEvents="none" style={{ width: 132 }}>{sport}</View>}<View style={{ flex: 1, gap: 4 }}><Text style={f.muted}>Bugün hareket günü</Text><Text style={[f.title, T.title(20)]}>{workoutOn(w, date).title}</Text><Text style={{ color: C.coral, fontSize: 14, fontWeight: '600' }}>Spor kombinimi göster</Text></View></Pressable>}
    {adding && <AddFood avoid={w.avoid} onClose={() => setAdding(false)} onAdd={entries => { update(v => editDay(v, date, d => ({ ...d, entries: [...d.entries, ...entries] }))); setAdding(false); }} />}
  </>;
}

const KIND = { besin: 'Resmi besin listesinden', benzer: 'En yakın üründen tahmin', tarif: 'Tarife göre tahmin' };
const portionKcal = (item: Item) => estimate({ item, grams: item.grams });
type Row = { key: string; item: Item; typed: string };
function AddFood({ avoid, onClose, onAdd }: { avoid: AvoidId[]; onClose: () => void; onAdd: (entries: Entry[]) => void }) {
  const [text, setText] = useState(''), [picked, setPicked] = useState<Row[]>([]), [batch, setBatch] = useState(0), [open, setOpen] = useState<string>(), [category, setCategory] = useState(CATALOG[0].name);
  const [own, setOwn] = useState(false), [name, setName] = useState(''), [kcal, setKcal] = useState(''), [error, setError] = useState('');
  const read = readMeal(text);
  // Foods read from the text and foods picked from the list are one list. The keys stay the same when a
  // written food is turned into a picked one, so a field being edited keeps its focus.
  const all: Row[] = [...picked, ...read.found.map((found, index) => ({ key: `${batch}-${index}`, item: found.item, typed: String(found.grams) }))];
  const rows = all.map(row => { const grams = parseNumber(row.typed), valid = grams > 0 && grams <= 5000; return { ...row, grams, valid, values: estimate({ item: row.item, grams: valid ? grams : 0 }) }; });
  const sum = total(rows.map(row => row.values)), spread = rows.reduce((sofar, row) => sofar + row.values.spread, 0);
  const suggestions = suggest(read.unknown[read.unknown.length - 1] ?? '');
  // Any change to a row settles the written foods and leaves only the words that were not understood.
  function change(next: (rows: Row[]) => Row[], left = read.unknown) {
    setPicked(next(all)); setError('');
    if (read.found.length || left !== read.unknown) { setText(left.join(', ')); setBatch(value => value + 1); }
  }
  const setGrams = (key: string, typed: string) => change(list => list.map(row => row.key === key ? { ...row, typed } : row));
  const step = (row: typeof rows[number], direction: 1 | -1) => { const size = row.item.piece ?? row.item.grams / 2; setGrams(row.key, String(Math.min(5000, Math.max(Math.round(size), Math.round((row.valid ? row.grams : 0) + direction * size))))); };
  const pick = (item: Item, left?: string[]) => change(list => [...list, { key: entryId(), item, typed: String(item.grams) }], left);
  function add() {
    if (rows.some(row => !row.valid)) { setError('Miktarları 1 ile 5000 gram arasında yaz.'); return; }
    onAdd(rows.map(({ item, grams, values }) => ({ id: entryId(), name: `${item.name} · ${tr(grams, 0)} g`, kcal: values.kcal, protein: values.protein, carbs: values.carbs, fat: values.fat, ...(values.spread ? { spread: values.spread } : {}) })));
  }
  function addOwn() {
    const energy = parseNumber(kcal);
    if (!name.trim() || !(energy > 0 && energy <= 5000)) { setError('Yediğinin adını ve 1 ile 5000 arasında kalorisini yaz.'); return; }
    onAdd([{ id: entryId(), name: name.trim(), kcal: energy, protein: 0, carbs: 0, fat: 0 }]);
  }
  const footer = rows.length > 0 && <View style={{ borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 10 }}><View style={{ width: '100%', maxWidth: 656, alignSelf: 'center', gap: 8 }}>
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 13 }}>{error}</Text>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><View style={{ flex: 1 }}><Text style={{ ...T.title(22), color: C.ink }}>{spread ? '~' : ''}{kcalText(sum.kcal)} kcal</Text><Text style={[f.muted, { fontSize: 12, lineHeight: 17 }]}>{spread ? range(sum.kcal, spread).replace(' kcal', ' arası') : `${rows.length} yiyecek`}</Text></View><View style={{ flex: 1 }}><Primary label="Güne ekle" onPress={add} /></View></View>
  </View></View>;
  return <Sheet title="Ne yedin?" onClose={onClose} footer={footer}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 6, borderRadius: T.r(16), borderWidth: 1, borderColor: C.line, backgroundColor: C.field }}>
      <MaterialCommunityIcons name="silverware-fork-knife" size={20} color={C.green} />
      <TextInput accessibilityLabel="Yediklerini yaz" placeholder="Örneğin kuru fasulye, pilav" placeholderTextColor={C.muted} value={text} onChangeText={value => { setText(value); setError(''); }} returnKeyType="done" submitBehavior="blurAndSubmit" multiline {...(Platform.OS === 'web' ? { rows: 1 } : {})} maxLength={300} style={{ flex: 1, minHeight: 52, maxHeight: 110, paddingTop: 16, paddingBottom: 14, fontSize: 16, color: C.ink }} />
      {!!text && <Pressable accessibilityRole="button" accessibilityLabel="Yazdıklarımı temizle" onPress={() => setText('')} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close-circle" size={20} color={C.rail} /></Pressable>}
    </View>
    {read.unknown.length > 0 && <View style={{ gap: 8 }}>
      <Text accessibilityLiveRegion="polite" style={{ color: suggestions.length ? C.muted : C.warningText, fontSize: 13, lineHeight: 20 }}>{suggestions.length ? `“${read.unknown[read.unknown.length - 1]}” için bunlardan biri mi?` : `Tanımadım ve hesaba katmadım: ${read.unknown.join(', ')}. Aşağıdan elle ekleyebilirsin.`}</Text>
      {suggestions.length > 0 && <View style={f.row}>{suggestions.map(item => <Chip key={item.id} label={item.name} onPress={() => pick(item, read.unknown.slice(0, -1))} />)}</View>}
    </View>}
    {rows.map(row => { const { key, item, typed, values } = row, clash = avoidedIn(item.parts.map(([food]) => food), avoid); return <View key={key} style={{ padding: 14, gap: 12, borderRadius: T.r(18), backgroundColor: C.panel }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Tile icon={iconOf(item.id)} large /><View style={{ flex: 1 }}><Text style={[f.text, { fontSize: 15, fontWeight: '600' }]}>{item.name}</Text><Text style={f.muted}>{range(values.kcal, values.spread)}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={`${item.name} yiyeceğini çıkar`} onPress={() => change(list => list.filter(entry => entry.key !== key))} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={19} color={C.muted} /></Pressable></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Round icon="remove" label={`${item.name} miktarını azalt`} onPress={() => step(row, -1)} /><View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: T.r(12), borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, paddingRight: 10 }}><TextInput accessibilityLabel={`${item.name} miktarı, gram`} value={typed} onChangeText={value => setGrams(key, value)} keyboardType="decimal-pad" maxLength={5} style={{ width: 54, height: 38, padding: 0, fontSize: 15, textAlign: 'center', color: C.ink }} /><Text style={f.muted}>g</Text></View><Round icon="add" label={`${item.name} miktarını artır`} onPress={() => step(row, 1)} />
        <Text style={[f.muted, { flex: 1, textAlign: 'right', fontSize: 12 }]}>{row.valid ? item.piece ? `${tr(row.grams / item.piece)} adet` : `${tr(row.grams / item.grams)} porsiyon` : ''}</Text></View>
      {clash.length > 0 && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ionicons name="alert-circle-outline" size={18} color={C.warningText} /><Text style={{ flex: 1, color: C.warningText, fontSize: 13, lineHeight: 19 }}>Yiyemediklerin arasında: {clash.map(id => AVOID[id].label).join(', ')}</Text></View>}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === key }} disabled={item.kind !== 'tarif'} hitSlop={8} onPress={() => setOpen(open === key ? undefined : key)}><Text style={[f.muted, { fontSize: 12, color: C.green }]}>{KIND[item.kind]}{item.kind === 'tarif' ? open === key ? ' · gizle' : ' · içindekiler' : ''}</Text></Pressable>
      {open === key && <Text style={f.muted}>{item.grams} gramlık porsiyonda: {item.parts.map(([food, weight]) => `${FOODS[food].name} ${weight} g`).join(' · ')}</Text>}
    </View>; })}
    {spread > 0 && <Text style={f.muted}>Değerler tarife, yağa ve porsiyona göre değişir. {tr(sum.protein, 0)} g protein · {tr(sum.carbs, 0)} g karbonhidrat · {tr(sum.fat, 0)} g yağ</Text>}
    <Text accessibilityRole="header" style={[f.title, { ...T.title(21), marginTop: 10 }]}>Listeden seç</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -22, flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 22 }}>{CATALOG.map(entry => { const on = entry.name === category; return <Pressable key={entry.name} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setCategory(entry.name)} style={{ width: 76, alignItems: 'center', gap: 7 }}><View style={{ width: 56, height: 56, borderRadius: T.r(18), alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : C.panel }}><MaterialCommunityIcons name={entry.icon} size={27} color={on ? C.white : C.green} /></View><Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', color: on ? C.ink : C.muted, fontWeight: on ? '600' : '400' }}>{entry.name}</Text></Pressable>; })}</ScrollView>
    <View>{CATALOG.find(entry => entry.name === category)!.items.map((item, index) => { const values = portionKcal(item), count = all.filter(row => row.item.id === item.id).length; return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name} ekle, ${item.grams} gram, ${range(values.kcal, values.spread)}`} onPress={() => pick(item)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: index ? 1 : 0, borderColor: C.line, opacity: pressed ? .6 : 1 })}>
      <Tile icon={iconOf(item.id)} /><View style={{ flex: 1 }}><Text style={f.text}>{item.name}</Text><Text style={[f.muted, { fontSize: 12, lineHeight: 17 }]}>{item.grams} g · {range(values.kcal, values.spread)}</Text></View><View style={{ width: 32, height: 32, borderRadius: T.r(16), alignItems: 'center', justifyContent: 'center', backgroundColor: count ? C.green : C.pale }}><Ionicons name={count ? 'checkmark' : 'add'} size={18} color={count ? C.white : C.ink} /></View></Pressable>; })}</View>
    <View style={[f.panel, { marginTop: 14 }]}><Pressable accessibilityRole="button" accessibilityState={{ expanded: own }} onPress={() => { setOwn(!own); setError(''); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tile icon="barcode" /><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>Paketli ürün ekle</Text><Text style={[f.muted, { fontSize: 12 }]}>Etiketindeki kaloriyi kendin gir</Text></View><Ionicons name={own ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted} /></Pressable>
      {own && <><TextInput accessibilityLabel="Yiyeceğin adı" placeholder="Yiyeceğin adı" placeholderTextColor={C.muted} value={name} onChangeText={setName} maxLength={60} style={f.input} /><TextInput accessibilityLabel="Kalori" placeholder="Kalori (kcal)" placeholderTextColor={C.muted} value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" maxLength={6} style={f.input} /><Text style={[f.muted, { fontSize: 12 }]}>Protein, karbonhidrat ve yağ hesaba katılmaz.</Text>{!!error && !rows.length && <Text style={{ color: C.warningText }}>{error}</Text>}<Action label="Bunu ekle" onPress={addOwn} /></>}</View>
  </Sheet>;
}
function Program({ w, today, update, onEdit, onNotice }: { onEdit: (step: Step) => void; w: Wellness; today: string; update: (change: (w: Wellness) => Wellness) => void; onNotice: (text: string) => void }) {
  const [date, setDate] = useState(today);
  const menu = dayMenu(w, date), sum = total(menu.map(entry => entry.nutrition)), goal = targets(w), eaten = dayLog(w, date).entries, missing = emptySlots(w);
  function toggle(planned: PlannedMeal) {
    if (!isEaten(w, date, planned.meal.slot)) onNotice('Öğünün bugüne eklendi.');
    update(v => toggleMeal(v, date, planned));
  }
  const spread = menu.reduce((all, entry) => all + (entry.nutrition.spread ?? 0), 0);
  return <>
    <TableCard w={w} onEdit={() => onEdit('Sofran')} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 16 }}>{weekFrom(today).map((entry, index) => <Chip key={entry} label={index ? `${DAYS[weekday(entry)]} ${Number(entry.slice(8))}` : 'Bugün'} selected={date === entry} onPress={() => setDate(entry)} />)}</ScrollView>
    <View style={{ marginTop: 18 }}><Text style={f.title}>{prettyDate(date)}</Text><Text style={f.muted}>{spread ? 'yaklaşık ' : ''}{kcalText(sum.kcal)} kcal · {Math.round(sum.protein)} g protein · hedefin {kcalText(goal.kcal)} kcal, {goal.protein} g</Text></View>
    {menu.map(planned => { const { meal, parts, nutrition: values } = planned, done = eaten.some(entry => entry.meal === meal.slot); return <View key={meal.slot} style={f.panel}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tile icon={MEAL_ICON[meal.slot]} /><Text style={{ color: C.coral, fontSize: 11, letterSpacing: 1.5, fontWeight: '700' }}>{meal.slot.toLocaleUpperCase('tr')}</Text></View><Text style={f.muted}>{range(values.kcal, values.spread ?? 0)}</Text></View>
      <Text style={f.title}>{meal.name}</Text>
      {meal.own && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart" size={14} color={C.coral} /><Text style={[f.muted, { color: C.coral }]}>Senin öğünün, porsiyonu hedefine göre</Text></View>}
      <Text style={f.muted}>{parts.map(part => `${itemOf(part.food).name} ${amount(part)}`).join(' · ')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>{date === today && <View style={{ flex: 1 }}><Action label={done ? '✓ Yedim' : 'Bunu yedim'} onPress={() => toggle(planned)} /></View>}{!done && canSwap(w, meal.slot) && <View style={{ flex: 1 }}><Action label="Değiştir" onPress={() => update(v => swapMeal(v, date, meal.slot))} /></View>}</View>
    </View>; })}
    {missing.length > 0 && <View style={f.panel}><Text style={f.text}>Yiyemediklerine göre {missing.map(slot => slot.toLocaleLowerCase('tr')).join(', ')} için uygun bir öğünümüz kalmadı. Bu yüzden menü günlük hedefinin altında kalıyor. Seçimlerini yukarıdaki Sofram kartından düzenleyebilirsin.</Text></View>}
    <Text style={f.muted}>Porsiyonlar kalori hedefine göre ayarlanır. Alerjin varsa kullandığın ürünün etiketini ayrıca kontrol et.</Text>
  </>;
}

// What the person eats now next to what the menu aims for, or the question itself when it was never asked.
function TableCard({ w, onEdit }: { w: Wellness; onEdit: () => void }) {
  const now = usualDay(w), goal = targets(w), complete = now && now.slots >= 3, low = now ? now.kcal - now.spread : 0, high = now ? now.kcal + now.spread : 0;
  if (!w.table) return <View style={[f.panel, { backgroundColor: C.warmPanel }]}><Text style={f.title}>Menün sana benzesin</Text><Text style={f.text}>Normal bir günde ne yediğini ve evinde neler olduğunu söyle, menünü alıştığın öğünlerden kuralım.</Text><Primary label="Soframı anlat" onPress={onEdit} /></View>;
  const verdict = !complete ? '' : low > goal.kcal ? `Yazdığın düzen günlük hedefinin üstünde görünüyor. Menüde aynı öğünlerin porsiyonunu ayarladık.` : high < goal.kcal ? 'Yazdığın düzen günlük hedefinin altında görünüyor. Unuttuğun bir şey olabilir; menü eksik kalanı tamamlıyor.' : 'Yazdığın düzen günlük hedefine yakın. Menü bunu koruyup dengeliyor.';
  return <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={f.title}>Sofram</Text><Pressable accessibilityRole="button" accessibilityLabel="Soframı düzenle" hitSlop={10} onPress={onEdit}><Text style={{ color: C.coral, fontSize: 14, fontWeight: '600' }}>Düzenle</Text></Pressable></View>
    {complete ? <><View style={{ flexDirection: 'row', gap: 18 }}>{([['Şimdiki düzenin', range(now.kcal, now.spread), `${Math.round(now.protein)} g protein`], ['Günlük hedefin', `${kcalText(goal.kcal)} kcal`, `${goal.protein} g protein`]] as const).map(([title, kcal, protein]) => <View key={title} style={{ flex: 1 }}><Text style={f.muted}>{title}</Text><Text style={[f.text, { fontSize: 16, fontWeight: '600' }]}>{kcal}</Text><Text style={f.muted}>{protein}</Text></View>)}</View><Text style={f.text}>{verdict}</Text></>
      : <Text style={f.text}>{now ? 'Yazdığın öğünler menünde. Kalan öğünlerini de eklersen şimdiki düzeninle hedefini karşılaştırabiliriz.' : 'Tarifler işaretlediğin yiyeceklere göre seçiliyor. Öğünlerini de yazarsan menüne ekleriz.'}</Text>}</View>;
}

function Chart({ points, target }: { points: { date: string; kg: number }[]; target?: number }) {
  const width = 300, height = 120, pad = 10, values = [...points.map(point => point.kg), ...(target ? [target] : [])];
  const low = Math.min(...values) - .5, high = Math.max(...values) + .5, first = Date.parse(points[0].date), span = Date.parse(points[points.length - 1].date) - first || 1;
  const x = (date: string) => pad + (Date.parse(date) - first) / span * (width - 2 * pad), y = (kg: number) => pad + (high - kg) / (high - low) * (height - 2 * pad);
  const last = points[points.length - 1];
  return <View accessible accessibilityLabel={`Kilo geçmişi: ${tr(points[0].kg)} kilodan ${tr(last.kg)} kiloya`}><Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>{!!target && <Line x1={pad} x2={width - pad} y1={y(target)} y2={y(target)} stroke={C.coral} strokeWidth={1} strokeDasharray="4 4" />}<Polyline points={points.map(point => `${x(point.date)},${y(point.kg)}`).join(' ')} fill="none" stroke={C.green} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /><Circle cx={x(last.date)} cy={y(last.kg)} r={4} fill={C.green} /></Svg>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={f.muted}>{shortDate(points[0].date)} · {tr(points[0].kg)} kg</Text><Text style={f.muted}>{shortDate(last.date)} · {tr(last.kg)} kg</Text></View>{!!target && <Text style={f.muted}>Kesikli çizgi: hedefin, {tr(target)} kg</Text>}</View>;
}
function GoalView({ w, today, update, onEdit, onNotice }: { w: Wellness; today: string; update: (change: (w: Wellness) => Wellness) => void; onEdit: (step: Step) => void; onNotice: (text: string) => void }) {
  const [weight, setWeight] = useState('');
  const kg = currentWeight(w), goal = targets(w), steps = milestones(w), reached = steps.length > 0 && steps.every(step => step.done);
  function save() {
    const value = parseNumber(weight);
    if (!(value >= 30 && value <= 300)) { onNotice('Kilonu 30 ile 300 arasında yaz.'); return; }
    update(v => logWeight(v, today, value)); setWeight(''); onNotice('Kilon kaydedildi. Kalori hedefin buna göre güncellendi.');
  }
  return <>
    <View style={f.panel}><Text style={f.title}>{tr(kg)} kg</Text>
      {w.weights.length > 1 ? <Chart points={w.weights} target={steps.length ? w.target : undefined} /> : <Text style={f.muted}>Haftada bir, sabah aç karnına tartılman yeterli. İkinci kaydından sonra grafiğini göreceksin.</Text>}
      <View style={{ flexDirection: 'row', gap: 8 }}><TextInput accessibilityLabel="Bugünkü kilon" placeholder="Bugünkü kilon" placeholderTextColor={C.muted} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" maxLength={5} style={[f.input, { flex: 1, minWidth: 0 }]} /><Action label="Kaydet" onPress={save} /></View>
      {bmi(kg, w.height) < 18.5 && <Text style={f.text}>Kilon boyuna göre düşük görünüyor. Bir doktora danışman iyi olur.</Text>}</View>
    {steps.length > 0 && <View style={f.panel}><Text style={f.title}>Hedefe giden yol</Text>
      {steps.map((step, index) => <View key={index} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Ionicons name={step.done ? 'checkmark-circle' : index === steps.length - 1 ? 'flag-outline' : 'ellipse-outline'} size={24} color={step.done ? C.green : C.coral} /><Text style={[f.text, { flex: 1, fontWeight: '600' }]}>{index + 1}. adım · {tr(step.kg)} kg</Text><Text style={f.muted}>{step.done ? 'Tamam' : step.weeks ? `yaklaşık ${rangeText(step.weeks, 1)} hafta` : ''}</Text></View>)}
      <Text style={f.muted}>{reached ? 'Hedefine ulaştın. Kalori hedefin artık kilonu korumaya göre.' : 'Süreler tahmindir. Vücut zamanla uyum sağlar, bu yüzden değişimin yavaşlaması normaldir.'}{goal.limited ? ' Kalori hedefin çok düşmesin diye seçtiğin tempoyu biraz yavaşlattık.' : ''}</Text></View>}
    {!reached && <Forecast w={w} today={today} />}
    {w.routine ? <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={f.title}>Haftalık antrenmanın</Text><Pressable accessibilityRole="button" accessibilityLabel="Antrenman saatlerimi düzenle" hitSlop={10} onPress={() => onEdit('Zamanın')}><Text style={{ color: C.coral, fontSize: 14, fontWeight: '600' }}>Düzenle</Text></Pressable></View>
      <Text style={f.muted}>{w.routine.trainDays.length} gün, {w.routine.trainDays.length * w.routine.minutes} dakika. Dinlenmeye göre fazladan yaklaşık {rangeText(weekBurn(w))} kcal.</Text>
      {sessions(w).map((session, index) => <DayRow key={index} day={DAYS[index]} now={index === weekday(today)} title={session?.title ?? 'Dinlenme'} detail={session ? `${session.time} · yaklaşık ${rangeText(burned(session, kg))} kcal` : ''} moves={session?.moves} />)}
      <Text style={f.muted}>Dünya Sağlık Örgütü yetişkinlere haftada en az 150 dakika orta tempolu hareket önerir, azı da hiç yoktan iyidir. Ağrı, baş dönmesi veya göğüste baskı hissedersen dur.</Text></View>
    : <View style={[f.panel, { backgroundColor: C.warmPanel }]}><Text style={f.title}>Boş saatlerine sığan antrenmanlar</Text><Text style={f.text}>İş saatlerini ve ne kadar vaktin olduğunu söyle. Günlerini, hareketlerini, yaklaşık kaç kalori yakacağını ve hedefine etkisini gösterelim.</Text><Primary label="Zamanımı anlat" onPress={() => onEdit('Zamanın')} />
      {WORKOUTS[w.goal].map((workout, index) => <DayRow key={index} day={DAYS[index]} now={index === weekday(today)} title={workout.title} detail={workout.detail} />)}</View>}
    <View style={f.panel}><Text style={f.title}>Hesap nasıl yapıldı?</Text>
      <Text style={f.text}>Dinlenirken harcadığın: {kcalText(goal.resting)} kcal</Text><Text style={f.text}>Hareketinle birlikte: {kcalText(goal.daily)} kcal</Text><Text style={f.text}>Günlük hedefin: {kcalText(goal.kcal)} kcal</Text>
      <Text style={f.muted}>Dinlenme enerjisi Mifflin-St Jeor formülüyle boy, kilo, yaş ve cinsiyetten hesaplanır{w.sex === 'Belirtmek istemiyorum' ? '; cinsiyet belirtmediğin için iki formülün ortası alınır' : ''}. Sonuç hareket düzeyinle çarpılır (×{tr(ACTIVITIES[w.activity].factor, 3)}). 1 kg yaklaşık 7.700 kcal kabul edilir. Antrenmanlarda yalnızca dinlenmenin üstünde harcadığın sayılır, bu yüzden spor saatinin gösterdiğinden düşük görünebilir. Sürelerin uzun ucu, menünün etkisinin dörtte üçü ve antrenmanın etkisinin yarısı gerçekleşirse diye hesaplanır; bu paylar bizim varsayımımızdır. Gerçek ihtiyacın kişiden kişiye değişir.</Text>
      <Action label="Bilgilerimi ve hedefimi düzenle" onPress={() => onEdit('Sen')} /></View>
  </>;
}

function DayRow({ day, now, title, detail, moves }: { day: string; now: boolean; title: string; detail: string; moves?: Session['moves'] }) {
  const [open, setOpen] = useState(false);
  return <Pressable accessibilityRole={moves ? 'button' : undefined} accessibilityState={moves && { expanded: open }} disabled={!moves} onPress={() => setOpen(!open)} style={{ gap: 10 }}><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: moves ? 44 : undefined }}><Text style={[f.text, { width: 34, color: now ? C.coral : C.green, fontWeight: '700' }]}>{day}</Text><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: moves || detail ? '600' : '400', color: moves || detail ? C.ink : C.muted }]}>{title}</Text>{!!detail && <Text style={f.muted}>{detail}</Text>}</View>{moves && <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={17} color={C.muted} />}</View>{open && moves && <Moves moves={moves} />}</Pressable>;
}
function Moves({ moves }: { moves: Session['moves'] }) {
  return <View style={{ gap: 9 }}>{moves.map(({ name, amount: much, tip }) => <View key={name} style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Text style={f.text}>{name}</Text>{!!tip && <Text style={[f.muted, { fontSize: 12, lineHeight: 17 }]}>{tip}</Text>}</View><Text style={f.muted}>{much}</Text></View>)}{moves.some(move => move.amount.includes('tur')) && <Text style={[f.muted, { fontSize: 12 }]}>Hareketleri sırayla yap: 40 saniye çalış, 20 saniye dinlen. Sona gelince başa dön.</Text>}</View>;
}
function SessionCard({ session, kg, done, onDone }: { session: Session; kg: number; done: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  return <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tile icon="run" large /><View style={{ flex: 1 }}><Text style={[f.text, { fontSize: 16, fontWeight: '600' }]}>{session.title}</Text><Text style={f.muted}>{session.time} · fazladan yaklaşık {rangeText(burned(session, kg))} kcal</Text></View></View>
    {open && <Moves moves={session.moves} />}
    <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Action label={done ? '✓ Yaptım' : 'Yaptım'} onPress={onDone} /></View><View style={{ flex: 1 }}><Action label={open ? 'Gizle' : 'Hareketleri gör'} onPress={() => setOpen(!open)} /></View></View>
    {done && <Text style={f.muted}>Yaktığını günlük kalori hedefine eklemiyoruz; hedefinin süresine zaten yansıyor.</Text>}</View>;
}
/** With the menu alone, and with the workouts: when the goal may be reached. */
function Forecast({ w, today }: { w: Wellness; today: string }) {
  if (w.goal === 'fit' || w.goal === 'koru' || w.target === undefined) return <View style={f.panel}><Text style={f.title}>Ne zaman fark ederim?</Text><Text style={f.text}>Bu hedefte kilo değişimi beklemiyoruz, bu yüzden sana güvenilir bir süre veremeyiz. İlerlemeni ayda bir aynı hareketleri kaç tekrar yapabildiğine bakarak izle.</Text></View>;
  const alone = weeksTo(w, w.target, false), both = w.routine && weeksTo(w, w.target, true); if (!alone) return null;
  const month = (weeks: number) => new Date(Date.parse(`${today}T12:00:00Z`) + weeks * 604800000).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const when = ([soon, late]: [number, number]) => month(soon) === month(late) ? month(soon) : `${month(soon)} – ${month(late)}`;
  const losing = w.goal === 'ince', lines: [string, [number, number]][] = losing ? [['Yalnızca menüyle', alone], ...(both && !movesCounted(w) ? [['Menü ve antrenmanla', both] as [string, [number, number]]] : [])] : [['Menü ve kuvvet antrenmanıyla', alone]];
  return <View style={f.panel}><Text style={f.title}>{tr(w.target)} kg ne zaman?</Text>
    {lines.map(([title, weeks]) => <View key={title} style={{ gap: 2 }}><Text style={f.muted}>{title}</Text><Text style={[f.text, { fontSize: 17, fontWeight: '600' }]}>yaklaşık {rangeText(weeks, 1)} hafta</Text><Text style={f.muted}>{when(weeks)}</Text></View>)}
    <Text style={f.muted}>{losing ? w.routine ? movesCounted(w) ? 'Haftalık sporunu günlük ihtiyacına zaten kattığımız için antrenmanları ikinci kez saymadık.' : 'Kısa antrenmanlar süreyi az kısaltır; asıl katkıları kasını korumaları ve formunu artırmalarıdır.' : 'Müsait saatlerini söylersen antrenmanların etkisini de gösteririz.' : 'Kuvvet antrenmanı yapmadan alınan kilonun çoğu kas olmaz.'} Bunlar tahmindir, söz değildir.</Text></View>;
}
