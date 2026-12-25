import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { AVOID, AVOID_GROUPS, AvoidId, avoidedIn } from './avoid';
import { prettyDate } from './day-date';
import { turkeyDate } from './day-planner';
import { toggleValue } from './domain';
import { Action, Chip, f as base } from './feature-ui';
import { Item, itemOf } from './dishes';
import { PageHead, Segments } from './page-ui';
import { CATEGORIES, FoodIcon, MEAL_ICON, iconOf } from './food-catalog';
import { FOODS } from './foods';
import { estimate, fold, readMeal } from './meal-text';
import { SafePage } from './safe-page';
import { C, T, themed } from './theme';
import { ACTIVITIES, DIETS, Entry, GOALS, Goal, PlannedMeal, SEXES, WATER_GLASSES, WORKOUTS, Wellness, amount, bmi, canSwap, currentWeight, dayLog, dayMenu, editDay, emptySlots, guided, habits, logWeight, milestones, parseNumber, swapMeal, targets, total, tr, validateWellness, weekFrom, weekProgress, weekday, isEaten, toggleMeal } from './wellness';

const f = themed(() => ({ ...base, title: { ...base.title, ...T.title(25) }, panel: { ...base.panel, padding: 20, gap: 12 }, input: { ...base.input, backgroundColor: C.bg, fontSize: 16, minHeight: 52 }, muted: { ...base.muted, fontSize: 13, lineHeight: 20 } }));
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const VIEWS = ['Bugün', 'Menüm', 'Hedefim'] as const;
export type WellnessView = typeof VIEWS[number];
const SOURCES: [string, string][] = [
  ['Mifflin ve ark. 1990, dinlenme enerjisi formülü', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
  ['Dünya Sağlık Örgütü, fiziksel aktivite önerileri', 'https://www.who.int/news-room/fact-sheets/detail/physical-activity'],
  ['ABD Tarım Bakanlığı, besin değerleri (FoodData Central)', 'https://fdc.nal.usda.gov/'],
];
const shortDate = (date: string) => prettyDate(date).replace(/ \d{4}$/, '');
const kcalText = (value: number) => Math.round(value).toLocaleString('tr-TR');

type Confirm = { title: string; body: string; label: string; action: () => void };
type Props = { view: WellnessView; onView: (view: WellnessView) => void; value?: Wellness; age?: number; onChange: (change: (previous?: Wellness) => Wellness | undefined) => void; onConfirm: (confirm: Confirm) => void; onNotice: (text: string) => void; sport?: React.ReactNode; onSportOutfit: () => void };

export function WellnessPage({ view, onView, sport, value, age, onChange, onConfirm, onNotice, onSportOutfit }: Props) {
  const [editing, setEditing] = useState(false);
  const today = turkeyDate();
  const update = (change: (w: Wellness) => Wellness) => onChange(previous => previous && change(previous));
  const setup = editing && <Setup value={value} age={age} onClose={() => setEditing(false)} onSave={(next, kg) => { onChange(previous => { const w = { ...next, weights: previous?.weights ?? [], days: previous?.days ?? {} }; return previous && currentWeight(previous) === kg ? w : logWeight(w, today, kg); }); setEditing(false); }} />;
  if (!value) return <>
    <Heading title="Dengeni bul" body="Üstündeki kadar, kendini nasıl hissettiğin de önemli." />
    <View style={[f.panel, { backgroundColor: C.warmPanel, borderRadius: T.r(25), marginTop: 22 }]}>
      <Text style={[f.title, T.title(30)]}>{'Boyun, kilon, hedefin.\nGerisini birlikte planlayalım.'}</Text>
      {([['flame-outline', 'Günlük kalori ihtiyacın'], ['restaurant-outline', 'Sana göre porsiyonlanmış haftalık menü'], ['flag-outline', 'İstediğin fiziğe adım adım bir yol']] as const).map(([icon, label]) => <View key={label} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Ionicons name={icon} size={20} color={C.coral} /><Text style={[f.text, { flex: 1 }]}>{label}</Text></View>)}
      <Primary label="Planımı oluştur" onPress={() => setEditing(true)} />
      <Text style={f.muted}>Bilgilerin bu cihazda kalır, hiçbir yere gönderilmez.</Text>
    </View>{setup}</>;
  const full = guided(value);
  return <>
    <Heading title="Dengem" body={full ? `Hedefin: ${GOALS[value.goal].toLocaleLowerCase('tr')}${value.target ? ` · ${tr(value.target)} kg` : ''}` : 'Küçük alışkanlıklar, iyi günler.'} />
    {full && <Segments options={VIEWS} value={view} onChange={onView} />}
    {!full && <View style={f.panel}><Text style={f.text}>{value.age < 18 ? '18 yaşından küçükler için kalori veya kilo hedefi hazırlamıyoruz. Beslenmenle ilgili soruların için bir doktora veya diyetisyene danış.' : 'Bu dönemde kalori ve kilo hedefini doktorun veya diyetisyeninle belirlemen gerekir. Burada günlük alışkanlıklarını takip edebilirsin.'}</Text><Action label="Bilgilerimi düzenle" onPress={() => setEditing(true)} /></View>}
    {(!full || view === 'Bugün') && <Today w={value} date={today} full={full} update={update} sport={sport} onSportOutfit={onSportOutfit} />}
    {full && view === 'Menüm' && <Program w={value} today={today} update={update} onNotice={onNotice} />}
    {full && view === 'Hedefim' && <GoalView w={value} today={today} update={update} onEdit={() => setEditing(true)} onNotice={onNotice} />}
    <View style={f.panel}><Text style={f.muted}>{full ? 'Hesaplar sağlıklı yetişkinler için yaklaşık değerlerdir ve tıbbi tavsiye değildir. ' : ''}Beslenmende büyük bir değişiklik yapmadan önce doktoruna veya bir diyetisyene danış.</Text>
      {full && <Text style={f.muted}>Tek tek besinlerin değerleri ABD Tarım Bakanlığı listesindendir. Türk yemekleri bu değerlerle, tipik bir tarifin malzemelerinden hesaplanır; ölçülmüş değer değil, tahmindir.</Text>}
      {full && SOURCES.map(([label, url]) => <Text key={url} accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => onNotice('Sayfa açılamadı. İnternet bağlantını kontrol et.')); }} style={[f.muted, { color: C.green, textDecorationLine: 'underline', paddingVertical: 4 }]}>{label}</Text>)}
      <Action label="Kilo ve beslenme kayıtlarımı sil" onPress={() => onConfirm({ title: 'Bu kayıtlar silinsin mi?', label: 'Kalıcı olarak sil', body: 'Boyun, kilo geçmişin, hedefin ve beslenme kayıtların silinecek. Gardırobun etkilenmez. Bu işlem geri alınamaz.', action: () => { onChange(() => undefined); onView('Bugün'); } })} /></View>
    {setup}
  </>;
}

function Heading({ title, body }: { title: string; body: string }) {
  return <><PageHead title={title} /><Text style={{ color: C.muted, fontSize: 14, lineHeight: 22 }}>{body}</Text></>;
}
function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 49, borderRadius: T.r(15), padding: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .75 : 1 })}><Text style={{ color: C.white, fontSize: 14, fontWeight: '600' }}>{label}</Text></Pressable>;
}
function Bar({ label, value, goal }: { label: string; value: number; goal: number }) {
  return <View accessible accessibilityLabel={`${label}: ${Math.round(value)} gram, hedef ${goal} gram`} style={{ gap: 5 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={f.muted}>{label}</Text><Text style={f.muted}>{Math.round(value)} / {goal} g</Text></View><View style={{ height: 5, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}><View style={{ height: 5, borderRadius: 3, width: `${Math.min(100, value / goal * 100)}%`, backgroundColor: C.green }} /></View></View>;
}
function Ring({ eaten, goal }: { eaten: number; goal: number }) {
  const size = 132, stroke = 10, radius = (size - stroke) / 2, length = 2 * Math.PI * radius, left = goal - eaten;
  return <View accessible accessibilityLabel={`${kcalText(eaten)} kalori alındı, günlük hedef ${kcalText(goal)}`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={{ position: 'absolute' }}><Circle cx={size / 2} cy={size / 2} r={radius} stroke={C.line} strokeWidth={stroke} fill="none" />{eaten > 0 && <Circle cx={size / 2} cy={size / 2} r={radius} stroke={C.coral} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={`${length} ${length}`} strokeDashoffset={length * (1 - Math.min(1, eaten / goal))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}</Svg>
    <Text style={{ ...T.title(29), color: C.ink }}>{kcalText(Math.abs(left))}</Text><Text style={f.muted}>{left >= 0 ? 'kcal kaldı' : 'kcal üzerinde'}</Text>
  </View>;
}
function Check({ title, detail, done, onPress }: { title: string; detail: string; done: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={title} onPress={onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}><Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={25} color={done ? C.green : C.rail} /><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>{title}</Text><Text style={f.muted}>{detail}</Text></View></Pressable>;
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
      {habits(w, date).map(habit => <Check key={habit.id} title={habit.title} detail={habit.detail} done={day.habits.includes(habit.id)} onPress={() => update(v => editDay(v, date, d => ({ ...d, habits: toggleValue(d.habits, habit.id) })))} />)}
      <Text style={f.muted}>Son 7 günde {weekProgress(w, date)} adım tamamladın.</Text>
    </View>
    {full && !WORKOUTS[w.goal][weekday(date)].rest && <Pressable accessibilityRole="button" accessibilityLabel="Spor kombinimi göster" onPress={onSportOutfit} style={[f.panel, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }]}>{sport && <View pointerEvents="none" style={{ width: 132 }}>{sport}</View>}<View style={{ flex: 1, gap: 4 }}><Text style={f.muted}>Bugün hareket günü</Text><Text style={[f.title, T.title(20)]}>{WORKOUTS[w.goal][weekday(date)].title}</Text><Text style={{ color: C.coral, fontSize: 14, fontWeight: '600' }}>Spor kombinimi göster</Text></View></Pressable>}
    {adding && <AddFood avoid={w.avoid} onClose={() => setAdding(false)} onAdd={entries => { update(v => editDay(v, date, d => ({ ...d, entries: [...d.entries, ...entries] }))); setAdding(false); }} />}
  </>;
}

const entryId = () => `y-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const KIND = { besin: 'Resmi besin listesinden', benzer: 'En yakın üründen tahmin', tarif: 'Tarife göre tahmin' };
const range = (kcal: number, spread: number) => spread ? `${kcalText(Math.round((kcal - spread) / 10) * 10)}–${kcalText(Math.round((kcal + spread) / 10) * 10)} kcal` : `${kcalText(kcal)} kcal`;
const portionKcal = (item: Item) => estimate({ item, grams: item.grams });
const CATALOG = CATEGORIES.map(category => ({ ...category, items: category.ids.map(itemOf) }));
const EVERYTHING = CATALOG.flatMap(category => category.items);
// What the person may be looking for while a word is still unknown: "merc" finds mercimek çorbası.
function suggest(word: string): Item[] {
  const typed = fold(word);
  return typed.length < 2 ? [] : EVERYTHING.filter(item => fold(item.name).split(/[\s(]+/).some(part => part.startsWith(typed))).slice(0, 5);
}

function Tile({ icon, large = false }: { icon: FoodIcon; large?: boolean }) {
  const size = large ? 46 : 36;
  return <View style={{ width: size, height: size, borderRadius: size * .32, backgroundColor: C.navActive, alignItems: 'center', justifyContent: 'center' }}><MaterialCommunityIcons name={icon} size={size * .54} color={C.coral} /></View>;
}
function Round({ icon, label, onPress, filled = false, disabled = false }: { icon: 'add' | 'remove' | 'close' | 'checkmark'; label: string; onPress: () => void; filled?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: T.r(19), alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? C.ink : C.bg, borderWidth: filled ? 0 : 1, borderColor: C.line, opacity: disabled ? .35 : pressed ? .6 : 1 })}><Ionicons name={icon} size={19} color={filled ? C.white : C.ink} /></Pressable>;
}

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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 6, borderRadius: T.r(16), borderWidth: 1, borderColor: C.line, backgroundColor: C.white }}>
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
function Sheet({ title, onClose, footer, children }: { title: string; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode }) {
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={{ borderBottomWidth: 1, borderColor: C.line }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingVertical: 12, width: '100%', maxWidth: 700, alignSelf: 'center' }}><Text accessibilityRole="header" style={[f.title, { ...T.title(27), flex: 1 }]}>{title}</Text><Round icon="close" label="Kapat" onPress={onClose} /></View></View>
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={f.content}>{children}</ScrollView>{footer}
  </KeyboardAvoidingView></SafePage></Modal>;
}

function AvoidField({ values, onChange }: { values: AvoidId[]; onChange: (values: AvoidId[]) => void }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState('');
  const typed = fold(query.trim());
  const groups = AVOID_GROUPS.map(([title, ids]) => [title, ids.filter(id => fold(`${AVOID[id].label} ${AVOID[id].detail ?? ''}`).includes(typed))] as const).filter(([, ids]) => ids.length);
  return <><Text style={{ marginTop: 14, fontSize: 13, color: C.green }}>Şunları yiyemem · isteğe bağlı</Text>
    {values.length > 0 && <View style={f.row}>{values.map(id => <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${AVOID[id].label} seçimini kaldır`} onPress={() => onChange(values.filter(value => value !== id))} style={[f.chip, f.chipSelected, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}><Text style={[f.chipText, f.chipTextSelected]}>{AVOID[id].label}</Text><Ionicons name="close" size={14} color={C.white} /></Pressable>)}</View>}
    <Pressable accessibilityRole="button" onPress={() => { setQuery(''); setOpen(true); }} style={[f.input, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}><MaterialCommunityIcons name="allergy" size={21} color={C.coral} /><Text style={[f.text, { flex: 1 }]}>{values.length ? 'Seçimleri düzenle' : 'Alerjen veya yiyecek seç'}</Text><Ionicons name="chevron-forward" size={18} color={C.muted} /></Pressable>
    {open && <Sheet title="Şunları yiyemem" onClose={() => setOpen(false)} footer={<View style={{ borderTopWidth: 1, borderColor: C.line, paddingHorizontal: 22, paddingVertical: 10 }}><Primary label={values.length ? `Tamam · ${values.length} seçim` : 'Tamam'} onPress={() => setOpen(false)} /></View>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: T.r(16), borderWidth: 1, borderColor: C.line, backgroundColor: C.white }}><Ionicons name="search" size={18} color={C.green} /><TextInput accessibilityLabel="Alerjen veya yiyecek ara" placeholder="Listede ara" placeholderTextColor={C.muted} value={query} onChangeText={setQuery} maxLength={40} autoCorrect={false} style={{ flex: 1, height: 50, fontSize: 16, color: C.ink }} /></View>
      {groups.map(([title, ids]) => <View key={title} style={{ gap: 10, marginTop: 10 }}><Text accessibilityRole="header" style={[f.title, { fontSize: 20 }]}>{title}</Text><View style={f.row}>{ids.map(id => { const on = values.includes(id), { label, detail } = AVOID[id]; return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => onChange(toggleValue(values, id))} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 14, paddingVertical: 8, borderRadius: T.r(16), borderWidth: 1, borderColor: on ? C.ink : C.line, backgroundColor: on ? C.ink : C.bg }}><Ionicons name={on ? 'checkmark-circle' : 'add-circle-outline'} size={18} color={on ? C.white : C.green} /><View><Text style={{ fontSize: 14, color: on ? C.white : C.ink }}>{label}</Text>{!!detail && <Text style={{ fontSize: 11, lineHeight: 15, color: on ? C.line : C.muted }}>{detail}</Text>}</View></Pressable>; })}</View></View>)}
      {!groups.length && <Text style={f.text}>Listede “{query.trim()}” yok.</Text>}
      <Text style={[f.muted, { marginTop: 12 }]}>Menüden çıkarılır, eklediğin yemekte varsa uyarırız. Uyarı bizim tarifimize göredir; hardal, kereviz, midye ve iz miktarlar gibi içerikleri göremeyiz. Alerjin varsa her zaman etiketi oku, dışarıda yerken sor.</Text>
    </Sheet>}</>;
}

function Program({ w, today, update, onNotice }: { w: Wellness; today: string; update: (change: (w: Wellness) => Wellness) => void; onNotice: (text: string) => void }) {
  const [date, setDate] = useState(today);
  const menu = dayMenu(w, date), sum = total(menu.map(entry => entry.nutrition)), goal = targets(w), eaten = dayLog(w, date).entries, missing = emptySlots(w);
  function toggle(planned: PlannedMeal) {
    if (!isEaten(w, date, planned.meal.slot)) onNotice('Öğünün bugüne eklendi.');
    update(v => toggleMeal(v, date, planned));
  }
  return <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 16 }}>{weekFrom(today).map((entry, index) => <Chip key={entry} label={index ? `${DAYS[weekday(entry)]} ${Number(entry.slice(8))}` : 'Bugün'} selected={date === entry} onPress={() => setDate(entry)} />)}</ScrollView>
    <View style={{ marginTop: 18 }}><Text style={f.title}>{prettyDate(date)}</Text><Text style={f.muted}>{kcalText(sum.kcal)} kcal · {Math.round(sum.protein)} g protein · hedefin {kcalText(goal.kcal)} kcal, {goal.protein} g</Text></View>
    {menu.map(planned => { const { meal, parts, nutrition: values } = planned, done = eaten.some(entry => entry.meal === meal.slot); return <View key={meal.slot} style={f.panel}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tile icon={MEAL_ICON[meal.slot]} /><Text style={{ color: C.coral, fontSize: 11, letterSpacing: 1.5, fontWeight: '700' }}>{meal.slot.toLocaleUpperCase('tr')}</Text></View><Text style={f.muted}>{kcalText(values.kcal)} kcal</Text></View>
      <Text style={f.title}>{meal.name}</Text>
      <Text style={f.muted}>{parts.map(part => `${FOODS[part.food].name} ${amount(part)}`).join(' · ')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>{date === today && <View style={{ flex: 1 }}><Action label={done ? '✓ Yedim' : 'Bunu yedim'} onPress={() => toggle(planned)} /></View>}{!done && canSwap(w, meal.slot) && <View style={{ flex: 1 }}><Action label="Değiştir" onPress={() => update(v => swapMeal(v, date, meal.slot))} /></View>}</View>
    </View>; })}
    {missing.length > 0 && <View style={f.panel}><Text style={f.text}>Yiyemediklerine göre {missing.map(slot => slot.toLocaleLowerCase('tr')).join(', ')} için uygun bir öğünümüz kalmadı. Bu yüzden menü günlük hedefinin altında kalıyor. Seçimlerini Hedefim bölümünden düzenleyebilirsin.</Text></View>}
    <Text style={f.muted}>Porsiyonlar kalori hedefine göre ayarlanır. Alerjin varsa kullandığın ürünün etiketini ayrıca kontrol et.</Text>
  </>;
}

function Chart({ points, target }: { points: { date: string; kg: number }[]; target?: number }) {
  const width = 300, height = 120, pad = 10, values = [...points.map(point => point.kg), ...(target ? [target] : [])];
  const low = Math.min(...values) - .5, high = Math.max(...values) + .5, first = Date.parse(points[0].date), span = Date.parse(points[points.length - 1].date) - first || 1;
  const x = (date: string) => pad + (Date.parse(date) - first) / span * (width - 2 * pad), y = (kg: number) => pad + (high - kg) / (high - low) * (height - 2 * pad);
  const last = points[points.length - 1];
  return <View accessible accessibilityLabel={`Kilo geçmişi: ${tr(points[0].kg)} kilodan ${tr(last.kg)} kiloya`}><Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>{!!target && <Line x1={pad} x2={width - pad} y1={y(target)} y2={y(target)} stroke={C.coral} strokeWidth={1} strokeDasharray="4 4" />}<Polyline points={points.map(point => `${x(point.date)},${y(point.kg)}`).join(' ')} fill="none" stroke={C.green} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /><Circle cx={x(last.date)} cy={y(last.kg)} r={4} fill={C.green} /></Svg>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={f.muted}>{shortDate(points[0].date)} · {tr(points[0].kg)} kg</Text><Text style={f.muted}>{shortDate(last.date)} · {tr(last.kg)} kg</Text></View>{!!target && <Text style={f.muted}>Kesikli çizgi: hedefin, {tr(target)} kg</Text>}</View>;
}
function GoalView({ w, today, update, onEdit, onNotice }: { w: Wellness; today: string; update: (change: (w: Wellness) => Wellness) => void; onEdit: () => void; onNotice: (text: string) => void }) {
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
      {steps.map((step, index) => <View key={index} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Ionicons name={step.done ? 'checkmark-circle' : index === steps.length - 1 ? 'flag-outline' : 'ellipse-outline'} size={24} color={step.done ? C.green : C.coral} /><Text style={[f.text, { flex: 1, fontWeight: '600' }]}>{index + 1}. adım · {tr(step.kg)} kg</Text><Text style={f.muted}>{step.done ? 'Tamam' : step.weeks ? `~${step.weeks} hafta` : ''}</Text></View>)}
      <Text style={f.muted}>{reached ? 'Hedefine ulaştın. Kalori hedefin artık kilonu korumaya göre.' : `Haftada yaklaşık ${tr(Math.abs(goal.weekly), 2)} kg değişim varsayılır. Süreler tahmindir, zamanla yavaşlaması normaldir.`}{goal.limited ? ' Kalori hedefin çok düşmesin diye seçtiğin tempoyu biraz yavaşlattık.' : ''}</Text></View>}
    <View style={f.panel}><Text style={f.title}>Haftalık hareket planı</Text>
      {WORKOUTS[w.goal].map((workout, index) => <View key={index} style={{ flexDirection: 'row', gap: 12 }}><Text style={[f.text, { width: 34, color: index === weekday(today) ? C.coral : C.green, fontWeight: '700' }]}>{DAYS[index]}</Text><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>{workout.title}</Text><Text style={f.muted}>{workout.detail}</Text></View></View>)}
      <Text style={f.muted}>Hareketleri kontrollü yap, haftalar içinde tekrar veya ağırlığı azar azar artır. Ağrı, baş dönmesi veya göğüste baskı hissedersen dur.</Text></View>
    <View style={f.panel}><Text style={f.title}>Hesap nasıl yapıldı?</Text>
      <Text style={f.text}>Dinlenirken harcadığın: {kcalText(goal.resting)} kcal</Text><Text style={f.text}>Hareketinle birlikte: {kcalText(goal.daily)} kcal</Text><Text style={f.text}>Günlük hedefin: {kcalText(goal.kcal)} kcal</Text>
      <Text style={f.muted}>Dinlenme enerjisi Mifflin-St Jeor formülüyle boy, kilo, yaş ve cinsiyetten hesaplanır{w.sex === 'Belirtmek istemiyorum' ? '; cinsiyet belirtmediğin için iki formülün ortası alınır' : ''}. Sonuç hareket düzeyinle çarpılır (×{tr(ACTIVITIES[w.activity].factor, 3)}). 1 kg yaklaşık 7.700 kcal kabul edilir. Gerçek ihtiyacın kişiden kişiye değişir.</Text>
      <Action label="Bilgilerimi ve hedefimi düzenle" onPress={onEdit} /></View>
  </>;
}

function Setup({ value, age: profileAge, onSave, onClose }: { value?: Wellness; age?: number; onSave: (w: Omit<Wellness, 'weights' | 'days'>, kg: number) => void; onClose: () => void }) {
  const kgNow = value && currentWeight(value);
  const [height, setHeight] = useState(value ? tr(value.height) : ''), [weight, setWeight] = useState(kgNow ? tr(kgNow) : ''), [age, setAge] = useState(String(value?.age ?? profileAge ?? ''));
  const [sex, setSex] = useState<Wellness['sex']>(value?.sex ?? 'Belirtmek istemiyorum'), [activity, setActivity] = useState(value?.activity ?? 1), [goal, setGoal] = useState<Goal>(value?.goal ?? 'koru');
  const [target, setTarget] = useState(value?.target ? tr(value.target) : ''), [pace, setPace] = useState(value?.pace ?? .25);
  const [diet, setDiet] = useState<Wellness['diet']>(value?.diet ?? DIETS[0]), [avoid, setAvoid] = useState(value?.avoid ?? []), [care, setCare] = useState(value?.care ?? false), [error, setError] = useState('');
  const minor = parseNumber(age) < 18, aims = goal === 'ince' || goal === 'kas';
  function submit() {
    const kg = parseNumber(weight), next = { height: parseNumber(height), age: parseNumber(age), sex, activity, goal, target: aims ? parseNumber(target) : undefined, pace, diet, avoid, care };
    const problem = validateWellness(next, kg);
    if (problem) { setError(problem); return; }
    if (next.target !== undefined && !Number.isFinite(next.target)) next.target = undefined;
    // A new goal starts its own path; other edits keep the progress made so far.
    const same = value && value.goal === next.goal && value.target === next.target;
    onSave({ ...next, startWeight: same ? value.startWeight : kg }, kg);
  }
  const label = { marginTop: 14, fontSize: 13, color: C.green };
  return <Sheet title={value ? 'Bilgilerini düzenle' : 'Seni tanıyalım'} onClose={onClose}>
    <View style={{ flexDirection: 'row', gap: 10 }}>{([['Boy (cm)', height, setHeight, '170'], ['Kilo (kg)', weight, setWeight, '65'], ['Yaş', age, setAge, '30']] as const).map(([name, current, set, hint]) => <View key={name} style={{ flex: 1, gap: 8 }}><Text style={label}>{name}</Text><TextInput accessibilityLabel={name} value={current} onChangeText={set} placeholder={hint} placeholderTextColor={C.rail} keyboardType="decimal-pad" maxLength={5} style={f.input} /></View>)}</View>
    <Text style={label}>Cinsiyet · yalnızca kalori formülü için</Text><View style={f.row}>{SEXES.map(name => <Chip key={name} label={name} selected={sex === name} onPress={() => setSex(name)} />)}</View>
    <Text style={label}>Bir haftan nasıl geçiyor?</Text><View style={f.row}>{ACTIVITIES.map((entry, index) => <Chip key={entry.label} label={entry.label} selected={activity === index} onPress={() => setActivity(index)} />)}</View>
    <Text style={label}>Sağlık durumu</Text><Check title="Bana özel bir durum var" detail="Hamilelik, emzirme, yeme bozukluğu geçmişi, diyabet, kalp veya böbrek hastalığı gibi." done={care} onPress={() => setCare(!care)} />
    {care || minor ? <Text style={f.muted}>{minor ? '18 yaşından küçükler için' : 'Bu durumda'} kalori ve kilo hedefi hazırlamıyoruz. Su, uyku ve hareket alışkanlıklarını takip edebilirsin.</Text> : <>
      <Text style={label}>Nasıl bir fizik istiyorsun?</Text><View style={f.row}>{(Object.keys(GOALS) as Goal[]).map(key => <Chip key={key} label={GOALS[key]} selected={goal === key} onPress={() => { setGoal(key); setError(''); }} />)}</View>
      {aims && <><Text style={label}>Hedef kilon (kg)</Text><TextInput accessibilityLabel="Hedef kilon" value={target} onChangeText={setTarget} keyboardType="decimal-pad" maxLength={5} style={f.input} /></>}
      {goal === 'ince' && <><Text style={label}>Hangi tempoda?</Text><View style={f.row}><Chip label="Sakin · haftada 0,25 kg" selected={pace === .25} onPress={() => setPace(.25)} /><Chip label="Dengeli · haftada 0,5 kg" selected={pace === .5} onPress={() => setPace(.5)} /></View></>}
      <Text style={label}>Nasıl besleniyorsun?</Text><View style={f.row}>{DIETS.map(name => <Chip key={name} label={name} selected={diet === name} onPress={() => setDiet(name)} />)}</View>
      <AvoidField values={avoid} onChange={setAvoid} /></>}
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, lineHeight: 21 }}>{error}</Text>}
    <Primary label={value ? 'Kaydet' : 'Planımı hazırla'} onPress={submit} /><Text style={f.muted}>Bilgilerin bu cihazda kalır, hiçbir yere gönderilmez.</Text>
  </Sheet>;
}
