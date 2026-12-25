import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { angleAt, handsAt, handUnder, snapTo, tapHour, toMinutes, toTime, turn, wrap } from './clock-math';
import { Big, BottomSheet, s } from './page-ui';
import { C, T } from './theme';

// The sky behind the numbers through a day: soft, so the dark hands always stand out.
const SKY: [number, string, string][] = [[0, '#C9CCE8', '#B4B9DD'], [300, '#D3CFEA', '#EBD3DE'], [420, '#FBDCCB', '#FBEBCF'], [600, '#CFE6F4', '#EFF6EE'], [960, '#D3E7F1', '#FAEFD5'], [1140, '#F8D3C4', '#E5CBE1'], [1290, '#CFCCE9', '#BBBFE1'], [1440, '#C9CCE8', '#B4B9DD']];
const INK = '#2B2D42', ACCENT = '#B4506A';
const mix = (a: string, b: string, part: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - part) + parseInt(b.slice(i, i + 2), 16) * part).toString(16).padStart(2, '0')).join('');
function skyAt(minutes: number): [string, string] {
  const at = wrap(minutes), next = SKY.findIndex(([start]) => start > at), [from, topA, lowA] = SKY[next - 1], [to, topB, lowB] = SKY[next], part = (at - from) / (to - from);
  return [mix(topA, topB, part), mix(lowA, lowB, part)];
}
const spot = (angle: number, reach: number) => { const a = angle * Math.PI / 180; return { x: 100 + Math.sin(a) * reach, y: 100 - Math.cos(a) * reach }; };

/** A clock set by its own hands. They stay geared: a full turn of the minute hand moves the hour, and passing twelve changes the half of the day. */
export function ClockDial({ minutes, until, size = 250, onChange }: { minutes: number; until?: number; size?: number; onChange: (minutes: number) => void }) {
  const [live, setLive] = useState<number>();
  const shown = live ?? minutes, now = useRef({ minutes, onChange, size }); now.current = { minutes, onChange, size };
  const drag = useRef({ hand: 'minute' as 'hour' | 'minute', x: 0, y: 0, angle: 0, raw: 0, moved: false });
  const pan = useMemo(() => {
    const set = (value: number, hand: 'hour' | 'minute') => { const next = wrap(snapTo(value, hand === 'hour' ? 15 : 5)); if (next !== now.current.minutes) now.current.onChange(next); };
    const end = () => { if (drag.current.moved) set(drag.current.raw, drag.current.hand); else if (Math.hypot(drag.current.x, drag.current.y) > .6) now.current.onChange(tapHour(drag.current.angle, now.current.minutes)); setLive(undefined); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: ({ nativeEvent }) => {
        const half = now.current.size / 2, x = nativeEvent.locationX / half - 1, y = nativeEvent.locationY / half - 1, angle = angleAt(x, y);
        drag.current = { x, y, angle, raw: now.current.minutes, moved: false, hand: handUnder(angle, Math.hypot(x, y), now.current.minutes) };
      },
      onPanResponderMove: (_, g) => {
        const d = drag.current; if (!d.moved && Math.hypot(g.dx, g.dy) < 5) return;
        const half = now.current.size / 2, angle = angleAt(d.x + g.dx / half, d.y + g.dy / half), step = turn(d.angle, angle);
        d.moved = true; d.angle = angle; d.raw += step * (d.hand === 'hour' ? 2 : 1 / 6);
        setLive(d.raw); set(d.raw, d.hand);
      },
      onPanResponderRelease: end, onPanResponderTerminate: end,
    });
  }, []);
  const { hour, minute } = handsAt(shown), [top, low] = skyAt(shown), late = wrap(shown) >= 720, day = wrap(shown) >= 390 && wrap(shown) < 1170;
  const h = spot(hour, 46), m = spot(minute, 72), gone = until === undefined ? 0 : Math.min(359.9, wrap(until - shown) / 2), a = spot(hour, 95), b = spot(hour + gone, 95);
  return <View {...pan.panHandlers} accessible accessibilityRole="adjustable" accessibilityLabel="Saat" accessibilityValue={{ text: toTime(shown) }} accessibilityHint="Akrep veya yelkovanı sürükle" accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={({ nativeEvent }) => onChange(wrap(minutes + (nativeEvent.actionName === 'increment' ? 15 : -15)))} style={{ width: size, height: size, alignSelf: 'center' }}>
    <View pointerEvents="none"><Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs><LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={top} /><Stop offset="1" stopColor={low} /></LinearGradient></Defs>
      <Circle cx="100" cy="100" r="99" fill="url(#sky)" />
      {Array.from({ length: 60 }, (_, i) => { const from = spot(i * 6, i % 5 ? 89 : 87), to = spot(i * 6, 91); return <Line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={INK} strokeOpacity={i % 5 ? .22 : .5} strokeWidth={i % 5 ? .8 : 1.4} strokeLinecap="round" />; })}
      {gone > 0 && <Path d={`M${a.x} ${a.y} A95 95 0 ${gone > 180 ? 1 : 0} 1 ${b.x} ${b.y}`} stroke={ACCENT} strokeOpacity={.55} strokeWidth="4" strokeLinecap="round" fill="none" />}
      <Line x1="100" y1="100" x2={m.x} y2={m.y} stroke={ACCENT} strokeWidth="3" strokeLinecap="round" /><Circle cx={m.x} cy={m.y} r="7" fill={ACCENT} /><Circle cx={m.x} cy={m.y} r="2.4" fill="#FFFFFF" />
      <G><Line x1="100" y1="100" x2={h.x} y2={h.y} stroke={INK} strokeWidth="6" strokeLinecap="round" /><Circle cx={h.x} cy={h.y} r="8.5" fill={INK} /><Circle cx={h.x} cy={h.y} r="2.8" fill="#FFFFFF" /></G>
      <Circle cx="100" cy="100" r="5.5" fill={INK} /><Circle cx="100" cy="100" r="2" fill="#FFFFFF" />
    </Svg>
    {Array.from({ length: 12 }, (_, i) => { const place = spot(i * 30, 77), on = Math.floor(wrap(shown) / 60) % 12 === i; return <Text key={i} allowFontScaling={false} style={{ position: 'absolute', left: place.x / 200 * size - 15, top: place.y / 200 * size - 10, width: 30, textAlign: 'center', fontSize: 14, lineHeight: 20, fontWeight: on ? '700' : '500', color: INK, opacity: on ? 1 : .68 }}>{late ? i + 12 : i}</Text>; })}
    <Ionicons name={day ? 'sunny' : 'moon'} size={size * .085} color={day ? '#E0A448' : '#6D73A8'} style={{ position: 'absolute', top: size * .245, left: size * .4575 }} /></View>
  </View>;
}

/** Morning or evening half of the dial. */
export function HalfDay({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const late = wrap(minutes) >= 720;
  return <View accessibilityRole="radiogroup" style={[s.segments, { marginTop: 0, marginBottom: 0, alignSelf: 'center', width: 250 }]}>{[false, true].map(half => <Pressable key={String(half)} accessibilityRole="radio" accessibilityState={{ checked: late === half }} onPress={() => { if (late !== half) onChange(wrap(minutes + 720)); }} style={[s.segment, { minHeight: 38 }, late === half && s.segmentOn]}><Text style={[s.segmentText, late === half && { color: C.ink, fontWeight: '600' }]}>{half ? '12:00 – 23:59' : '00:00 – 11:59'}</Text></Pressable>)}</View>;
}

/** A form field for one time of day ("19:00"). Its clock opens over the page it is on, also inside a full-screen page. */
export function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState<number>();
  return <View><Text style={s.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}. Değiştir`} onPress={() => setDraft(toMinutes(value))} style={[s.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}><Text style={{ color: C.ink, fontSize: 17, fontVariant: ['tabular-nums'] }}>{value}</Text><Ionicons name="time-outline" size={20} color={C.green} /></Pressable>
    {draft !== undefined && <BottomSheet title={label} onClose={() => setDraft(undefined)}>
      <Text style={[T.title(44), { color: C.ink, textAlign: 'center' }]}>{toTime(draft)}</Text>
      <ClockDial minutes={draft} onChange={setDraft} /><HalfDay minutes={draft} onChange={setDraft} />
      <Big label="Tamam" icon="checkmark" onPress={() => { onChange(toTime(draft)); setDraft(undefined); }} />
    </BottomSheet>}
  </View>;
}
