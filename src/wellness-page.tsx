import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { prettyDate } from './day-date';
import { turkeyDate } from './day-planner';
import { toggleValue } from './domain';
import { Action, Chip, f as base } from './feature-ui';
import { FOODS, Slot } from './foods';
import { estimate, readMeal } from './meal-text';
import { SelectList } from './profile';
import { C, SERIF } from './theme';
import { ACTIVITIES, AVOIDS, DIETS, Entry, GOALS, Goal, PlannedMeal, SEXES, WATER_GLASSES, WORKOUTS, Wellness, amount, bmi, currentWeight, dayLog, dayMenu, editDay, guided, habits, logWeight, milestones, parseNumber, swapMeal, targets, total, tr, validateWellness, weekFrom, weekProgress, weekday } from './wellness';

const f = { ...base, title: { ...base.title, fontFamily: SERIF, fontSize: 25 }, panel: { ...base.panel, padding: 20, gap: 12 }, input: { ...base.input, backgroundColor: C.bg, fontSize: 16, minHeight: 52 }, muted: { ...base.muted, fontSize: 13, lineHeight: 20 } };
const DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const VIEWS = ['Bugün', 'Program', 'Hedefim'] as const;
const SOURCES: [string, string][] = [
  ['Mifflin ve ark. 1990, dinlenme enerjisi formülü', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
  ['Dünya Sağlık Örgütü, fiziksel aktivite önerileri', 'https://www.who.int/news-room/fact-sheets/detail/physical-activity'],
  ['ABD Tarım Bakanlığı, besin değerleri (FoodData Central)', 'https://fdc.nal.usda.gov/'],
];
const shortDate = (date: string) => prettyDate(date).replace(/ \d{4}$/, '');
const kcalText = (value: number) => Math.round(value).toLocaleString('tr-TR');

type Confirm = { title: string; body: string; label: string; action: () => void };
type Props = { value?: Wellness; age?: number; onChange: (change: (previous?: Wellness) => Wellness | undefined) => void; onConfirm: (confirm: Confirm) => void; onNotice: (text: string) => void; onSportOutfit: () => void };

export function WellnessPage({ value, age, onChange, onConfirm, onNotice, onSportOutfit }: Props) {
  const [view, setView] = useState<typeof VIEWS[number]>('Bugün');
  const [editing, setEditing] = useState(false);
  const today = turkeyDate();
  const update = (change: (w: Wellness) => Wellness) => onChange(previous => previous && change(previous));
  const setup = editing && <Setup value={value} age={age} onClose={() => setEditing(false)} onSave={(next, kg) => { onChange(previous => { const w = { ...next, weights: previous?.weights ?? [], days: previous?.days ?? {} }; return previous && currentWeight(previous) === kg ? w : logWeight(w, today, kg); }); setEditing(false); }} />;
  if (!value) return <>
    <Heading kicker="KENDİNE İYİ BAK." title="Dengeni bul." body="Üstündeki kadar, kendini nasıl hissettiğin de önemli." />
    <View style={[f.panel, { backgroundColor: C.warmPanel, borderRadius: 25, marginTop: 22 }]}>
      <Text style={[f.title, { fontSize: 30, lineHeight: 37 }]}>{'Boyun, kilon, hedefin.\nGerisini birlikte planlayalım.'}</Text>
      {([['flame-outline', 'Günlük kalori ihtiyacın'], ['restaurant-outline', 'Sana göre porsiyonlanmış haftalık menü'], ['flag-outline', 'İstediğin fiziğe adım adım bir yol']] as const).map(([icon, label]) => <View key={label} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Ionicons name={icon} size={20} color={C.coral} /><Text style={[f.text, { flex: 1 }]}>{label}</Text></View>)}
      <Primary label="Planımı oluştur" onPress={() => setEditing(true)} />
      <Text style={f.muted}>Bilgilerin bu cihazda kalır, hiçbir yere gönderilmez.</Text>
    </View>{setup}</>;
  const full = guided(value);
  return <>
    <Heading kicker="KENDİNE İYİ BAK." title="Dengem." body={full ? `Hedefin: ${GOALS[value.goal].toLocaleLowerCase('tr')}${value.target ? ` · ${tr(value.target)} kg` : ''}` : 'Küçük alışkanlıklar, iyi günler.'} />
    {full && <View style={[f.row, { marginTop: 18 }]}>{VIEWS.map(name => <Chip key={name} label={name} selected={view === name} onPress={() => setView(name)} />)}</View>}
    {!full && <View style={f.panel}><Text style={f.text}>{value.age < 18 ? '18 yaşından küçükler için kalori veya kilo hedefi hazırlamıyoruz. Beslenmenle ilgili soruların için bir doktora veya diyetisyene danış.' : 'Bu dönemde kalori ve kilo hedefini doktorun veya diyetisyeninle belirlemen gerekir. Burada günlük alışkanlıklarını takip edebilirsin.'}</Text><Action label="Bilgilerimi düzenle" onPress={() => setEditing(true)} /></View>}
    {(!full || view === 'Bugün') && <Today w={value} date={today} full={full} update={update} onSportOutfit={onSportOutfit} />}
    {full && view === 'Program' && <Program w={value} today={today} update={update} onNotice={onNotice} />}
    {full && view === 'Hedefim' && <GoalView w={value} today={today} update={update} onEdit={() => setEditing(true)} onNotice={onNotice} />}
    <View style={f.panel}><Text style={f.muted}>{full ? 'Hesaplar sağlıklı yetişkinler için yaklaşık değerlerdir ve tıbbi tavsiye değildir. ' : ''}Beslenmende büyük bir değişiklik yapmadan önce doktoruna veya bir diyetisyene danış.</Text>
      {full && <Text style={f.muted}>Tek tek besinlerin değerleri ABD Tarım Bakanlığı listesindendir. Türk yemekleri bu değerlerle, tipik bir tarifin malzemelerinden hesaplanır; ölçülmüş değer değil, tahmindir.</Text>}
      {full && SOURCES.map(([label, url]) => <Text key={url} accessibilityRole="link" onPress={() => { Linking.openURL(url).catch(() => onNotice('Sayfa açılamadı. İnternet bağlantını kontrol et.')); }} style={[f.muted, { color: C.green, textDecorationLine: 'underline', paddingVertical: 4 }]}>{label}</Text>)}
      <Action label="Kilo ve beslenme kayıtlarımı sil" onPress={() => onConfirm({ title: 'Bu kayıtlar silinsin mi?', label: 'Kalıcı olarak sil', body: 'Boyun, kilo geçmişin, hedefin ve beslenme kayıtların silinecek. Gardırobun etkilenmez. Bu işlem geri alınamaz.', action: () => { onChange(() => undefined); setView('Bugün'); } })} /></View>
    {setup}
  </>;
}

function Heading({ kicker, title, body }: { kicker: string; title: string; body: string }) {
  return <><Text style={{ color: C.green, fontSize: 11, letterSpacing: 1.7, fontWeight: '700', marginBottom: 9 }}>{kicker}</Text><Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 32, lineHeight: 40, letterSpacing: -1, color: C.ink, marginBottom: 8 }}>{title}</Text><Text style={{ color: C.muted, fontSize: 14, lineHeight: 22 }}>{body}</Text></>;
}
function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 49, borderRadius: 15, padding: 14, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .75 : 1 })}><Text style={{ color: C.white, fontSize: 14, fontWeight: '600' }}>{label}</Text></Pressable>;
}
function Bar({ label, value, goal }: { label: string; value: number; goal: number }) {
  return <View accessible accessibilityLabel={`${label}: ${Math.round(value)} gram, hedef ${goal} gram`} style={{ flex: 1, gap: 6 }}><Text style={f.muted}>{label}</Text><View style={{ height: 6, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, value / goal * 100)}%`, backgroundColor: C.green }} /></View><Text style={[f.text, { fontSize: 12 }]}>{Math.round(value)} / {goal} g</Text></View>;
}
function Ring({ eaten, goal }: { eaten: number; goal: number }) {
  const size = 176, stroke = 12, radius = (size - stroke) / 2, length = 2 * Math.PI * radius, left = goal - eaten;
  return <View accessible accessibilityLabel={`${kcalText(eaten)} kalori alındı, günlük hedef ${kcalText(goal)}`} style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={{ position: 'absolute' }}><Circle cx={size / 2} cy={size / 2} r={radius} stroke={C.line} strokeWidth={stroke} fill="none" />{eaten > 0 && <Circle cx={size / 2} cy={size / 2} r={radius} stroke={C.coral} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={`${length} ${length}`} strokeDashoffset={length * (1 - Math.min(1, eaten / goal))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}</Svg>
    <Text style={{ fontFamily: SERIF, fontSize: 38, color: C.ink }}>{kcalText(Math.abs(left))}</Text><Text style={f.muted}>{left >= 0 ? 'kcal kaldı' : 'kcal üzerinde'}</Text>
  </View>;
}
function Check({ title, detail, done, onPress }: { title: string; detail: string; done: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={title} onPress={onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}><Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={25} color={done ? C.green : C.rail} /><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>{title}</Text><Text style={f.muted}>{detail}</Text></View></Pressable>;
}

function Today({ w, date, full, update, onSportOutfit }: { w: Wellness; date: string; full: boolean; update: (change: (w: Wellness) => Wellness) => void; onSportOutfit: () => void }) {
  const [adding, setAdding] = useState(false);
  const day = dayLog(w, date), eaten = total(day.entries), spread = day.entries.reduce((sum, entry) => sum + (entry.spread ?? 0), 0), goal = full ? targets(w) : undefined;
  const setWater = (water: number) => update(v => editDay(v, date, d => ({ ...d, water })));
  return <>
    {goal && <View style={f.panel}>
      <Ring eaten={eaten.kcal} goal={goal.kcal} />
      <Text style={[f.muted, { textAlign: 'center' }]}>Hedef {kcalText(goal.kcal)} kcal · alınan {spread ? 'yaklaşık ' : ''}{kcalText(eaten.kcal)}{spread ? ` (±${kcalText(Math.round(spread / 10) * 10)})` : ''}</Text>
      <View style={{ flexDirection: 'row', gap: 14 }}><Bar label="Protein" value={eaten.protein} goal={goal.protein} /><Bar label="Karbonhidrat" value={eaten.carbs} goal={goal.carbs} /><Bar label="Yağ" value={eaten.fat} goal={goal.fat} /></View>
      <Primary label="Yediğimi ekle" onPress={() => setAdding(true)} />
      {day.entries.map(entry => <View key={entry.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: C.line, paddingTop: 8 }}><Text style={[f.text, { flex: 1 }]}>{entry.name}</Text><Text style={f.muted}>{entry.spread ? '~' : ''}{kcalText(entry.kcal)} kcal</Text><Pressable accessibilityRole="button" accessibilityLabel={`${entry.name} kaydını sil`} onPress={() => update(v => editDay(v, date, d => ({ ...d, entries: d.entries.filter(item => item.id !== entry.id) })))} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={18} color={C.muted} /></Pressable></View>)}
    </View>}
    <View style={f.panel}><View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}><Text style={f.title}>Su</Text><Text style={f.muted}>{day.water} / {WATER_GLASSES} bardak</Text></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{Array.from({ length: WATER_GLASSES }, (_, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={`${index + 1} bardak su`} accessibilityState={{ selected: index < day.water }} onPress={() => setWater(day.water === index + 1 ? index : index + 1)} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={index < day.water ? 'water' : 'water-outline'} size={26} color={index < day.water ? C.green : C.rail} /></Pressable>)}</View></View>
    <View style={f.panel}><Text style={f.title}>Bugünün adımları</Text>
      {habits(w, date).map(habit => <Check key={habit.id} title={habit.title} detail={habit.detail} done={day.habits.includes(habit.id)} onPress={() => update(v => editDay(v, date, d => ({ ...d, habits: toggleValue(d.habits, habit.id) })))} />)}
      <Text style={f.muted}>Son 7 günde {weekProgress(w, date)} adım tamamladın.</Text>
      {full && !WORKOUTS[w.goal][weekday(date)].rest && <Action label="Spor kombinimi seç" onPress={onSportOutfit} />}</View>
    {adding && <AddFood onClose={() => setAdding(false)} onAdd={entries => { update(v => editDay(v, date, d => ({ ...d, entries: [...d.entries, ...entries] }))); setAdding(false); }} />}
  </>;
}

const entryId = () => `y-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const KIND = { besin: 'Resmi besin listesinden', benzer: 'En yakın üründen tahmin', tarif: 'Tarife göre tahmin' };
const EXAMPLES = ['Kuru fasulye', 'Pilav', 'Mercimek çorbası', 'Ayran', 'Menemen', '2 dilim ekmek', 'Lahmacun', 'Çoban salata'];
const range = (kcal: number, spread: number) => spread ? `${kcalText(Math.round((kcal - spread) / 10) * 10)}–${kcalText(Math.round((kcal + spread) / 10) * 10)} kcal` : `${kcalText(kcal)} kcal`;
function AddFood({ onClose, onAdd }: { onClose: () => void; onAdd: (entries: Entry[]) => void }) {
  const [text, setText] = useState(''), [weights, setWeights] = useState<Record<string, string>>({}), [open, setOpen] = useState<string>(), [name, setName] = useState(''), [kcal, setKcal] = useState(''), [error, setError] = useState('');
  const read = readMeal(text);
  const rows = read.found.map((found, index) => {
    const key = `${index}-${found.item.id}-${found.grams}`, typed = weights[key], grams = typed === undefined ? found.grams : parseNumber(typed);
    const valid = grams > 0 && grams <= 5000;
    return { key, item: found.item, typed: typed ?? String(found.grams), grams, valid, values: estimate({ item: found.item, grams: valid ? grams : 0 }) };
  });
  const sum = total(rows.map(row => row.values)), spread = rows.reduce((all, row) => all + row.values.spread, 0);
  function add() {
    if (rows.some(row => !row.valid)) { setError('Miktarları 1 ile 5000 gram arasında yaz.'); return; }
    onAdd(rows.map(({ item, grams, values }) => ({ id: entryId(), name: `${item.name} · ${tr(grams, 0)} g`, kcal: values.kcal, protein: values.protein, carbs: values.carbs, fat: values.fat, ...(values.spread ? { spread: values.spread } : {}) })));
  }
  function addOwn() {
    const energy = parseNumber(kcal);
    if (!name.trim() || !(energy > 0 && energy <= 5000)) { setError('Yediğinin adını ve 1 ile 5000 arasında kalorisini yaz.'); return; }
    onAdd([{ id: entryId(), name: name.trim(), kcal: energy, protein: 0, carbs: 0, fat: 0 }]);
  }
  return <Sheet title="Ne yedin?" onClose={onClose}>
    <TextInput accessibilityLabel="Yediklerini yaz" placeholder="Kuru fasulye pilav, yarım porsiyon cacık…" placeholderTextColor={C.muted} value={text} onChangeText={value => { setText(value); setError(''); }} multiline maxLength={300} style={[f.input, { minHeight: 84, textAlignVertical: 'top' }]} />
    <View style={f.row}>{EXAMPLES.map(label => <Chip key={label} label={label} onPress={() => setText(value => value.trim() ? `${value.trim().replace(/,$/, '')}, ${label.toLocaleLowerCase('tr')}` : label)} />)}</View>
    {rows.map(({ key, item, typed, values }) => <View key={key} style={[f.panel, { marginVertical: 4, padding: 16, gap: 6 }]}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><View style={{ flex: 1 }}><Text style={[f.text, { fontWeight: '600' }]}>{item.name}</Text><Text style={f.muted}>{range(values.kcal, values.spread)}</Text></View><TextInput accessibilityLabel={`${item.name} miktarı, gram`} value={typed} onChangeText={value => setWeights(all => ({ ...all, [key]: value }))} keyboardType="decimal-pad" maxLength={5} style={[f.input, { width: 76, minHeight: 44, padding: 8, textAlign: 'center' }]} /><Text style={f.muted}>g</Text></View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === key }} disabled={item.kind !== 'tarif'} onPress={() => setOpen(open === key ? undefined : key)} style={{ minHeight: item.kind === 'tarif' ? 32 : 20, justifyContent: 'center' }}><Text style={[f.muted, { color: C.green }]}>{KIND[item.kind]}{item.kind === 'tarif' ? open === key ? ' · gizle' : ' · içindekiler' : ''}</Text></Pressable>
      {open === key && <Text style={f.muted}>{item.grams} gramlık porsiyonda: {item.parts.map(([food, weight]) => `${FOODS[food].name} ${weight} g`).join(' · ')}</Text>}
    </View>)}
    {read.unknown.length > 0 && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, fontSize: 13, lineHeight: 20 }}>Tanımadım ve hesaba katmadım: {read.unknown.join(', ')}. Aşağıdan elle ekleyebilirsin.</Text>}
    {rows.length > 0 && <><Text style={f.title}>Toplam {spread ? 'yaklaşık ' : ''}{kcalText(sum.kcal)} kcal</Text><Text style={f.muted}>{spread ? `Tarife, yağa ve porsiyona göre ${range(sum.kcal, spread)} arasında olabilir. ` : ''}{tr(sum.protein, 0)} g protein · {tr(sum.carbs, 0)} g karbonhidrat · {tr(sum.fat, 0)} g yağ</Text>
      {!!error && <Text style={{ color: C.warningText }}>{error}</Text>}<Primary label="Güne ekle" onPress={add} /></>}
    <View style={f.panel}><Text style={f.title}>Kalorisini biliyor musun?</Text><Text style={f.muted}>Paketinde yazan kaloriyi elle girebilirsin. Protein, karbonhidrat ve yağ hesaba katılmaz.</Text><TextInput accessibilityLabel="Yiyeceğin adı" placeholder="Yiyeceğin adı" placeholderTextColor={C.muted} value={name} onChangeText={setName} maxLength={60} style={f.input} /><TextInput accessibilityLabel="Kalori" placeholder="Kalori (kcal)" placeholderTextColor={C.muted} value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" maxLength={6} style={f.input} />{!!error && !rows.length && <Text style={{ color: C.warningText }}>{error}</Text>}<Action label="Bunu ekle" onPress={addOwn} /></View>
  </Sheet>;
}
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafeAreaView style={f.page}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={f.content}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text accessibilityRole="header" style={[f.title, { fontSize: 30, flex: 1 }]}>{title}</Text><Pressable accessibilityRole="button" accessibilityLabel="Kapat" onPress={onClose} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={24} color={C.ink} /></Pressable></View>
    {children}</ScrollView></KeyboardAvoidingView></SafeAreaView></Modal>;
}

function Program({ w, today, update, onNotice }: { w: Wellness; today: string; update: (change: (w: Wellness) => Wellness) => void; onNotice: (text: string) => void }) {
  const [date, setDate] = useState(today);
  const menu = dayMenu(w, date), sum = total(menu.map(entry => entry.nutrition)), goal = targets(w), eaten = dayLog(w, date).entries;
  function toggle(planned: PlannedMeal) {
    const { meal } = planned, done = eaten.some(entry => entry.meal === meal.slot);
    update(v => editDay(v, date, d => ({ ...d, entries: done ? d.entries.filter(entry => entry.meal !== meal.slot) : [...d.entries, { ...planned.nutrition, id: entryId(), name: meal.name, meal: meal.slot }], meals: Object.fromEntries(menu.map(item => [item.meal.slot, item.meal.id])) })));
    if (!done) onNotice('Öğünün bugüne eklendi.');
  }
  return <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 16 }}>{weekFrom(today).map((entry, index) => <Chip key={entry} label={index ? `${DAYS[weekday(entry)]} ${Number(entry.slice(8))}` : 'Bugün'} selected={date === entry} onPress={() => setDate(entry)} />)}</ScrollView>
    <View style={{ marginTop: 18 }}><Text style={f.title}>{prettyDate(date)}</Text><Text style={f.muted}>{kcalText(sum.kcal)} kcal · {Math.round(sum.protein)} g protein · hedefin {kcalText(goal.kcal)} kcal, {goal.protein} g</Text></View>
    {menu.map(planned => { const { meal, parts, nutrition: values } = planned, done = eaten.some(entry => entry.meal === meal.slot); return <View key={meal.slot} style={f.panel}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: C.coral, fontSize: 11, letterSpacing: 1.5, fontWeight: '700' }}>{meal.slot.toLocaleUpperCase('tr')}</Text><Text style={f.muted}>{kcalText(values.kcal)} kcal</Text></View>
      <Text style={f.title}>{meal.name}</Text>
      <Text style={f.muted}>{parts.map(part => `${FOODS[part.food].name} ${amount(part)}`).join(' · ')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>{date === today && <View style={{ flex: 1 }}><Action label={done ? '✓ Yedim' : 'Bunu yedim'} onPress={() => toggle(planned)} /></View>}{!done && <View style={{ flex: 1 }}><Action label="Değiştir" onPress={() => update(v => swapMeal(v, date, meal.slot as Slot))} /></View>}</View>
    </View>; })}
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
      <SelectList label="Menüde olmasın · isteğe bağlı" options={AVOIDS} values={avoid} multiple onChange={next => setAvoid(next as Wellness['avoid'])} /></>}
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: C.warningText, lineHeight: 21 }}>{error}</Text>}
    <Primary label={value ? 'Kaydet' : 'Planımı hazırla'} onPress={submit} /><Text style={f.muted}>Bilgilerin bu cihazda kalır, hiçbir yere gönderilmez.</Text>
  </Sheet>;
}
