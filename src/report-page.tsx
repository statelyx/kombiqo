import React, { useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Switch } from './controls';
import { exportBoard } from './board-export';
import type { AppData, Garment, Outfit } from './domain';
import { turkeyDate } from './day-planner';
import { addDays } from './day-date';
import { OutfitRack, partsOf } from './outfit-rack';
import { Big, FullPage, Line, RoundButton, Section, s } from './page-ui';
import { dayLabel } from './place-sheet';
import { remindersAvailable } from './reminders';
import { Report, WEEKS_BACK, headline, mondayOf, newToo, reportWeek, weekText, weeklyReport } from './report';
import { C, STAGE, T } from './theme';
import { forgottenPieces, waitingPieces } from './forgotten';
import { WATER_GLASSES, tr } from './wellness';
import { kcalText } from './wellness-ui';
import { ToneBar, WeekRail } from './week-rail';

type Props = { data: AppData; onClose: () => void; onWorn: (outfit: Outfit, date: string) => void; onGarment: (item: Garment) => void; onWeek: () => void; onBalance: () => void; onHealth: () => void; /** Answers whether the phone allows it. */ onRemind: (on: boolean) => Promise<boolean> };
const ten = (value: number) => kcalText(Math.round(value / 10) * 10);
function foodText({ food }: Report) {
  if (!food) return '';
  if (food.kcal === undefined) return 'Ortalaman gün bitince görünür.';
  return `Yazdığın günlerde ortalama ${food.spread ? 'yaklaşık ' : ''}${ten(food.kcal)} kcal${food.goal ? `, günlük hedefin ${ten(food.goal)} kcal` : ''}. Yalnızca yazdıkların sayılır.`;
}
/** The week on one page: what was worn, how the meals went and whether the doses were taken. */
export function ReportPage({ data, onClose, onWorn, onGarment, onRemind, ...on }: Props) {
  const today = turkeyDate(), current = mondayOf(today), [start, setStart] = useState(reportWeek), [sharing, setSharing] = useState(false), [picked, setPicked] = useState<string>(), [refused, setRefused] = useState(false);
  const report = useMemo(() => weeklyReport(data, start), [data, start]), { days, food, water, doses, moves } = report;
  const shown = days.find(day => day.date === picked) ?? [...days].reverse().find(day => day.outfit) ?? days.find(day => day.planned), waiting = useMemo(() => forgottenPieces(waitingPieces(data, today))[0], [data, today]);
  const move = (by: number) => { setStart(addDays(start, by * 7)); setPicked(undefined); };
  return <FullPage title="Haftalık karnem" onClose={onClose}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={[s.text, { flex: 1, color: C.muted }]}>{weekText(report.start, report.end)}{start === current ? ' · bu hafta' : ''}</Text>
      {start > addDays(current, -7 * WEEKS_BACK) && <RoundButton icon="chevron-back" label="Önceki hafta" onPress={() => move(-1)} />}{start < current && <RoundButton icon="chevron-forward" label="Sonraki hafta" onPress={() => move(1)} />}</View>
    <Text accessibilityRole="header" style={[T.title(31), { color: C.ink, marginTop: 6 }]}>{headline(report)}</Text>
    <View style={{ backgroundColor: STAGE.wall, borderRadius: T.r(24), overflow: 'hidden', marginTop: 16, paddingBottom: 10 }}><WeekRail key={start} days={days} height={204} value={shown?.date} onSelect={setPicked} /></View>
    {shown && (shown.outfit ? <View style={{ marginTop: 16, gap: 10 }}><Text style={[T.title(20), { color: C.ink }]}>{dayLabel(shown.date)}</Text><OutfitRack parts={shown.items} height={200} onSelect={onGarment} /></View>
      : <View style={[s.panel, { marginTop: 14, gap: 12 }]}><View><Text style={[T.title(20), { color: C.ink }]}>{dayLabel(shown.date)}</Text><Text style={s.muted}>{shown.planned ? 'Bu güne bir kombin koymuştun. Onu mu giydin?' : 'Bu gün için not yok. Bugün sayfasında “Bugün giydim” dedikçe karnen dolar.'}</Text></View>
        {shown.planned && <><OutfitRack parts={partsOf(shown.planned, data.items)} height={150} /><Big secondary label="Evet, bunu giydim" icon="checkmark" onPress={() => onWorn(shown.planned!, shown.date)} /></>}</View>)}
    {report.dressed > 0 && <Section title="Dolabın">
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}><Figure value={String(report.dressed)} label="kombinli gün" /><Figure value={String(report.pieces)} label="farklı parça" />{newToo(report) && <Figure value={String(report.firsts.length)} label="ilk kez giyilen" />}</View>
      <ToneBar colors={report.colors} /><Text style={[s.muted, { marginTop: 8 }]}>En çok {report.colors.slice(0, 3).map(color => color.name.toLocaleLowerCase('tr')).join(', ')} giydin.</Text>
      {report.favourite && <Line icon="heart-outline" title={report.favourite.item.name} detail={`Haftanın gözdesi, ${report.favourite.times} gün`} onPress={() => onGarment(report.favourite!.item)} last />}
    </Section>}
    <Section title="Dengen">
      {food ? <Line icon="restaurant-outline" title={`${food.days} gün yediklerini yazdın`} detail={foodText(report)} onPress={on.onBalance} /> : <Line icon="restaurant-outline" title={data.wellness ? 'Bu hafta yemek notu yok' : 'Beslenmeni de karnende gör'} detail={data.wellness ? 'Yediğini Dengem’den ekleyebilirsin' : 'Beslenme planını oluştur, isteğe bağlı'} onPress={on.onBalance} />}
      {water && <Line icon="water-outline" title={`Günde ortalama ${tr(water.average)} bardak su`} detail={water.full ? `${water.full} gün ${WATER_GLASSES} bardağı tamamladın` : `Su yazdığın ${water.days} güne göre`} />}
      {moves > 0 && <Line icon="walk-outline" title={`${moves} gün hareket ettin`} />}
      {doses ? <Line icon="medkit-outline" title={doses.taken === doses.due ? 'İlaç ve vitaminlerin tamam' : `${doses.due} dozdan ${doses.taken} tanesi işaretli`} detail={doses.taken === doses.due ? `${doses.due} dozun hepsini işaretledin` : 'Aldığın hâlde işaretlemediklerin olabilir'} onPress={on.onHealth} last /> : !data.health?.items.length ? <Line icon="medkit-outline" title="İlaç düzenini de karnende gör" detail="İlaç veya vitamin ekle, isteğe bağlı" onPress={on.onHealth} last /> : null}
    </Section>
    <Section title="Yeni haftaya">
      {waiting && <Line icon="time-outline" title={`${waiting.item.name}, ${waiting.days} gündür askıda`} detail="Bu hafta ona bir gün ver" onPress={() => onGarment(waiting.item)} />}
      <Line icon="calendar-outline" title="Önümüzdeki yedi günü kur" detail="Kombinlerin şimdiden günlerine konsun" onPress={on.onWeek} last={!remindersAvailable} />
      {remindersAvailable && <Line icon="notifications-outline" title="Pazar akşamı haber ver" detail={refused ? 'Bildirim izni kapalı. Telefonunun Ayarlar bölümünden açabilirsin.' : 'Haftada bir kez, sessiz bir bildirim'} last><Switch accessibilityLabel="Karnem hazır olunca pazar akşamı haber ver" value={!!data.weeklyReport} onValueChange={value => { void onRemind(value).then(done => setRefused(!done)); }} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>}
    </Section>
    {report.dressed > 0 && <View style={{ marginTop: 22 }}><Big label="Kartımı paylaş" icon="share-outline" onPress={() => setSharing(true)} /></View>}
    {/* Inside this page, so that iPhone opens it on top instead of beside it. */}
    {sharing && <SharePage report={report} onClose={() => setSharing(false)} />}
  </FullPage>;
}
function Figure({ value, label, light }: { value: string; label: string; light?: boolean }) {
  return <View accessible accessibilityLabel={`${value} ${label}`} style={{ flex: 1 }}><Text style={[T.title(30), { color: light ? STAGE.ink : C.ink }]}>{value}</Text><Text style={[s.muted, light && { color: STAGE.ink, opacity: .75 }]}>{label}</Text></View>;
}

// The picture leaves the phone, so it starts with clothes only. Meals and doses are added by hand, as counts; the
// name of a medicine, a calorie figure or a weight is never part of it.
function SharePage({ report, onClose }: { report: Report; onClose: () => void }) {
  const card = useRef<View>(null), [meals, setMeals] = useState(false), [health, setHealth] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const { food, water, doses, moves } = report, balance = [food && `${food.days} gün öğün notu`, water && `günde ${tr(water.average)} bardak su`, moves > 0 && `${moves} gün hareket`].filter(Boolean).join(' · ');
  const extra = [meals && balance, health && doses && `İlaç ve vitamin düzeni %${Math.round(doses.taken / doses.due * 100)}`].filter((text): text is string => !!text);
  async function share() {
    setBusy(true); setProblem('');
    try { await exportBoard(card, { title: 'Haftalık karneni paylaş', file: 'kombiqo-karne' }); } catch { setProblem('Görsel oluşturulamadı. Tekrar deneyebilirsin.'); } finally { setBusy(false); }
  }
  const choice = (title: string, detail: string, value: boolean, change: (on: boolean) => void, last = false) => <Line title={title} detail={detail} last={last}><Switch accessibilityLabel={title} value={value} onValueChange={change} trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} /></Line>;
  return <FullPage title="Kartını paylaş" onClose={onClose} footer={<View style={{ paddingHorizontal: 22, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}><Big label={busy ? 'Görsel hazırlanıyor…' : 'Paylaş'} icon="share-outline" disabled={busy} onPress={() => void share()} /></View>}>
    <View ref={card} collapsable={false} style={{ width: '100%', maxWidth: 420, alignSelf: 'center', aspectRatio: .75, backgroundColor: STAGE.wall, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '36%', backgroundColor: STAGE.floor }} />
      <View style={{ paddingHorizontal: 22, paddingTop: 20 }}><Text style={{ color: STAGE.ink, fontSize: 13, lineHeight: 18, opacity: .8 }}>{weekText(report.start, report.end)}</Text><Text style={[T.title(28), { color: STAGE.ink }]}>Haftamın askısı</Text></View>
      <View style={{ flex: 1, justifyContent: 'center' }}><WeekRail days={report.days} height={extra.length ? 196 : 226} still /></View>
      <View style={{ paddingHorizontal: 22, paddingBottom: 16, gap: 10 }}>
        <ToneBar colors={report.colors} height={10} />
        <View style={{ flexDirection: 'row', gap: 12 }}><Figure light value={String(report.dressed)} label="kombinli gün" /><Figure light value={String(report.pieces)} label="farklı parça" /><Text style={{ alignSelf: 'flex-end', color: STAGE.ink, fontSize: 14, opacity: .8 }}>kombiqo.</Text></View>
        {extra.map(text => <Text key={text} style={{ color: STAGE.ink, fontSize: 13, lineHeight: 18 }}>{text}</Text>)}
      </View>
    </View>
    {(!!balance || !!doses) && <View style={{ marginTop: 18 }}>
      {!!balance && choice('Beslenme ve hareket', 'Yalnızca gün sayıları. Kalorin ve kilon görünmez.', meals, setMeals, !doses)}
      {doses && choice('İlaç düzeni', 'Yalnızca yüzde. İlaçlarının adı görünmez.', health, setHealth, true)}
    </View>}
    <Text style={[s.muted, { marginTop: 14 }]}>{problem || 'Kart, sen paylaşana kadar telefonundan çıkmaz.'}</Text>
  </FullPage>;
}
