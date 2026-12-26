import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ClockDial, HalfDay } from './clock';
import { lasting, toMinutes, toTime } from './clock-math';
import { addDays, prettyDate } from './day-date';
import { AppData } from './domain';
import { plansOn, turkeyDate } from './day-planner';
import { Hour } from './hours';
import { Big, BottomSheet, s } from './page-ui';
import { dayLabel, dayName } from './place-sheet';
import { C, T } from './theme';

export type When = { date: string; time: string; endTime: string };
/** The next full hour, for three hours: a new plan starts from now, not from noon. Late at night it is for tomorrow. */
export function nextHours(date: string, now = new Date()): When {
  const today = turkeyDate(now), hour = new Date(now.getTime() + 10800000).getUTCHours() + 1;
  if (date !== today) return { date, time: '10:00', endTime: '13:00' };
  if (hour > 22) return { date: addDays(today, 1), time: '10:00', endTime: '13:00' };
  return { date: today, time: toTime(hour * 60), endTime: toTime((hour + 3) % 24 * 60) };
}
const CELL = 58, month = (date: string, options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }) => new Date(`${date}T12:00:00Z`).toLocaleDateString('tr-TR', { ...options, timeZone: 'UTC' });

/** Day and hours of a plan in one card; its sheet has the days on top and the clock below. */
export function WhenField({ value, data, hours = [], onChange }: { value: When; data: AppData; hours?: Hour[]; onChange: (when: When) => void }) {
  const [open, setOpen] = useState(false), over = toMinutes(value.endTime) <= toMinutes(value.time);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${prettyDate(value.date)}, ${value.time} ile ${value.endTime} arası. Günü ve saati değiştir`} onPress={() => setOpen(true)} style={({ pressed }) => [s.panel, { flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? .7 : 1 }]}>
      <View style={{ width: 54, borderRadius: T.r(14), overflow: 'hidden', backgroundColor: C.bg, alignItems: 'center', paddingBottom: 6 }}><Text style={{ width: '100%', textAlign: 'center', backgroundColor: C.coral, color: C.white, fontSize: 11, fontWeight: '700', paddingVertical: 3 }}>{month(value.date, { month: 'short' })}</Text><Text style={[T.title(25), { color: C.ink, marginTop: 3 }]}>{Number(value.date.slice(8))}</Text></View>
      <View style={{ flex: 1 }}><Text style={s.muted}>{dayLabel(value.date)}</Text><Text style={[T.title(24), { color: C.ink }]}>{value.time} – {value.endTime}</Text><Text style={s.muted}>{lasting(value.time, value.endTime)}{over ? ', ertesi güne geçiyor' : ''}</Text></View>
      <Ionicons name="time-outline" size={24} color={C.coral} />
    </Pressable>
    {open && <WhenSheet value={value} data={data} hours={hours} onClose={() => setOpen(false)} onChange={when => { onChange(when); setOpen(false); }} />}
  </>;
}
export function WhenSheet({ value, data, hours, onClose, onChange }: { value: When; data: AppData; hours: Hour[]; onClose: () => void; onChange: (when: When) => void }) {
  const [when, setWhen] = useState(value), [side, setSide] = useState<'time' | 'endTime'>('time'), [grid, setGrid] = useState(false);
  const { height } = useWindowDimensions(), today = turkeyDate(), dial = Math.max(180, Math.min(256, height * .3));
  const days = useMemo(() => { const list = Array.from({ length: 120 }, (_, i) => addDays(today, i)); return list.includes(value.date) ? list : [value.date, ...list]; }, []);
  const [seen, setSeen] = useState(value.date), at = Math.max(0, days.indexOf(when.date));
  const minutes = toMinutes(when[side]), past = when.date < today || when.date === today && toMinutes(when.time) < toMinutes(toTime((Date.now() + 10800000) % 86400000 / 60000)) && toMinutes(when.endTime) > toMinutes(when.time) && Date.parse(`${when.date}T${when.endTime}:00+03:00`) < Date.now();
  // Moving the start takes the end along, so the plan keeps its length.
  function setMinutes(next: number) { setWhen(now => side === 'time' ? { ...now, time: toTime(next), endTime: toTime(toMinutes(now.endTime) + next - toMinutes(now.time)) } : { ...now, endTime: toTime(next) }); }
  const degrees = (date: string) => { const own = hours.filter(hour => hour.date === date).map(hour => hour.temperature); return own.length > 3 ? { high: Math.max(...own), rain: hours.some(hour => hour.date === date && hour.rain) } : undefined; };
  return <BottomSheet title="Ne zaman?" onClose={onClose}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={[s.text, { fontWeight: '600' }]}>{month(grid ? when.date : seen)}</Text><Pressable accessibilityRole="button" onPress={() => setGrid(!grid)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 }}><Ionicons name={grid ? 'time-outline' : 'calendar-outline'} size={17} color={C.coral} /><Text style={s.link}>{grid ? 'Saate dön' : 'Bütün ay'}</Text></Pressable></View>
    {grid ? <MonthGrid value={when.date} data={data} onPick={date => { setWhen(now => ({ ...now, date })); setSeen(date); setGrid(false); }} /> : <>
      <FlatList horizontal data={days} keyExtractor={date => date} extraData={when.date} initialScrollIndex={Math.max(0, at - 1)} getItemLayout={(_, i) => ({ length: CELL, offset: CELL * i, index: i })} showsHorizontalScrollIndicator={false} snapToInterval={CELL} decelerationRate="fast" style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 18 }} scrollEventThrottle={64} onScroll={event => { const first = days[Math.max(0, Math.min(days.length - 1, Math.round(event.nativeEvent.contentOffset.x / CELL) + 1))]; if (first.slice(0, 7) !== seen.slice(0, 7)) setSeen(first); }}
        renderItem={({ item: date }) => { const on = date === when.date, sky = degrees(date), color = on ? C.white : C.ink; return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${dayLabel(date)}${sky ? `, ${sky.high} derece${sky.rain ? ', yağışlı' : ''}` : ''}`} onPress={() => setWhen(now => ({ ...now, date }))} style={{ width: CELL - 8, marginHorizontal: 4, height: 84, borderRadius: T.r(18), alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: on ? C.ink : C.panel }}>
          <Text style={{ fontSize: 12, color, opacity: .75 }}>{date === today ? 'Bugün' : dayName(date)}</Text><Text style={[T.title(22), { color }]}>{Number(date.slice(8))}</Text>{sky ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Ionicons name={sky.rain ? 'rainy' : 'sunny'} size={11} color={sky.rain ? '#7FA3CC' : '#DFA548'} /><Text style={{ fontSize: 11, color }}>{sky.high}°</Text></View> : <View style={{ width: 5, height: 5, borderRadius: 3, marginVertical: 5, backgroundColor: plansOn(data, date).length ? on ? C.white : C.coral : 'transparent' }} />}
        </Pressable>; }} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>{(['time', 'endTime'] as const).map(which => { const on = side === which; return <Pressable key={which} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setSide(which)} style={{ flex: 1, borderRadius: T.r(16), borderWidth: 2, borderColor: on ? C.ink : 'transparent', backgroundColor: C.panel, paddingVertical: 8, alignItems: 'center' }}><Text style={s.muted}>{which === 'time' ? 'Başlangıç' : 'Bitiş'}</Text><Text style={[T.title(29), { color: C.ink }]}>{when[which]}</Text></Pressable>; })}</View>
      <ClockDial minutes={minutes} until={side === 'time' ? toMinutes(when.endTime) : undefined} size={dial} onChange={setMinutes} />
      <HalfDay minutes={minutes} onChange={setMinutes} />
      <Text accessibilityLiveRegion="polite" style={[s.muted, { textAlign: 'center' }, past && { color: C.warningText }]}>{past ? 'Bu saat geçti.' : `Akrebi veya yelkovanı çevir · ${lasting(when.time, when.endTime)}`}</Text>
      <Big label={`${dayLabel(when.date)}, ${when.time}`} icon="checkmark" onPress={() => onChange(when)} /></>}
  </BottomSheet>;
}
/** A month to pick a day in; with `until` it shows a whole stay. */
export function MonthGrid({ value, until, empty, picked, data, onPick }: { value: string; until?: string; empty?: boolean; /** Several separate days, in place of `value`. */ picked?: string[]; data?: AppData; onPick: (date: string) => void }) {
  const [shown, setShown] = useState(value.slice(0, 7)), [year, number] = shown.split('-').map(Number), today = turkeyDate();
  const offset = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7, count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const shift = (by: number) => setShown(new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7));
  const arrow = (icon: 'chevron-back' | 'chevron-forward', label: string, by: number) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => shift(by)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color={C.ink} /></Pressable>;
  return <View style={{ minHeight: 345 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{arrow('chevron-back', 'Önceki ay', -1)}<Text style={[T.title(21), { color: C.ink }]}>{month(`${shown}-01`)}</Text>{arrow('chevron-forward', 'Sonraki ay', 1)}</View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(day => <Text key={day} style={[s.muted, { width: '14.28%', textAlign: 'center', paddingVertical: 6 }]}>{day}</Text>)}{Array.from({ length: offset + count }, (_, i) => { const day = i - offset + 1, date = `${shown}-${String(day).padStart(2, '0')}`, on = picked ? picked.includes(date) : !empty && (date === value || date === until), inside = !empty && !!until && date > value && date < until, gone = date < today; return day < 1 ? <View key={i} style={{ width: '14.28%' }} /> : <Pressable key={i} accessibilityRole="button" accessibilityLabel={prettyDate(date)} accessibilityState={{ selected: on, disabled: gone }} disabled={gone} onPress={() => onPick(date)} style={{ width: '14.28%', height: 46, alignItems: 'center', justifyContent: 'center' }}>{!empty && !!until && until > value && date >= value && date <= until && <View style={{ position: 'absolute', top: 3, height: 40, left: date === value ? '50%' : 0, right: date === until ? '50%' : 0, backgroundColor: C.navActive }} />}<View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.ink : date === today && !inside ? C.navActive : 'transparent' }}><Text style={{ color: on ? C.white : C.ink, opacity: gone ? .35 : 1, fontSize: 16 }}>{day}</Text>{!!data && plansOn(data, date).length > 0 && <View style={{ position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2, backgroundColor: on ? C.white : C.coral }} />}</View></Pressable>; })}</View>
  </View>;
}
