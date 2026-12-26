import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Hour, isNight } from './hours';
import { C, T } from './theme';

const CELL = 50, HIGH = 44;
/** Every hour of the day on one curve. `mark` tints the hours of a plan. */
export function HourlyWeather({ hours, mark, now = true }: { hours: Hour[]; mark?: { from: number; to: number }; now?: boolean }) {
  if (hours.length < 2) return null;
  const all = hours.map(hour => hour.temperature), low = Math.min(...all), span = Math.max(4, Math.max(...all) - low), width = hours.length * CELL;
  const points = hours.map((hour, i) => ({ x: i * CELL + CELL / 2, y: 8 + (1 - (hour.temperature - low) / span) * (HIGH - 16) }));
  const curve = points.reduce((path, point, i) => { if (!i) return `M${point.x} ${point.y}`; const before = points[i - 1], middle = (before.x + point.x) / 2; return `${path} C${middle} ${before.y} ${middle} ${point.y} ${point.x} ${point.y}`; }, '');
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Saat saat hava">
    <View style={{ width }}>
      <View style={{ flexDirection: 'row' }}>{hours.map((hour, i) => { const on = mark && hour.time >= mark.from && hour.time < mark.to, first = on && (!i || hour.time - 3600000 < mark.from) ? T.r(14) : 0, last = on && hour.time + 3600000 >= mark.to ? T.r(14) : 0; return <View key={hour.time} accessible accessibilityLabel={`${hour.hour}:00, ${hour.temperature} derece${hour.rain ? ', yağışlı' : ''}`} style={{ width: CELL, alignItems: 'center', paddingTop: 8, paddingBottom: HIGH + 34, backgroundColor: on ? C.navActive : 'transparent', borderTopLeftRadius: first, borderBottomLeftRadius: first, borderTopRightRadius: last, borderBottomRightRadius: last }}>
        <Text style={{ color: C.ink, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{hour.temperature}°</Text></View>; })}</View>
      <Svg width={width} height={HIGH} style={{ position: 'absolute', top: 30 }} pointerEvents="none"><Defs><LinearGradient id="warm" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.coral} stopOpacity={.22} /><Stop offset="1" stopColor={C.coral} stopOpacity={0} /></LinearGradient></Defs>
        <Path d={`${curve} L${points[points.length - 1].x} ${HIGH} L${points[0].x} ${HIGH} Z`} fill="url(#warm)" /><Path d={curve} stroke={C.coral} strokeWidth={2} fill="none" strokeLinecap="round" />{now && <Circle cx={points[0].x} cy={points[0].y} r={4} fill={C.coral} />}</Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, bottom: 6, flexDirection: 'row' }}>{hours.map((hour, i) => <View key={hour.time} style={{ width: CELL, alignItems: 'center', gap: 2 }}><Ionicons name={hour.rain ? 'rainy' : isNight(hour.time) ? 'moon' : 'sunny'} size={15} color={hour.rain ? '#6F93BE' : isNight(hour.time) ? '#8A8FBC' : '#DFA548'} /><Text style={{ color: C.muted, fontSize: 12, fontWeight: now && !i ? '700' : '400' }}>{now && !i ? 'Şimdi' : hour.hour === 0 ? 'Yarın' : `${String(hour.hour).padStart(2, '0')}`}</Text></View>)}</View>
    </View>
  </ScrollView>;
}
