import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { dayParts, Hour, isSteady } from './hours';
import { C, T } from './theme';

const CELL = 54;
const SKY = { rain: { name: 'rainy', color: '#6F93BE' }, night: { name: 'moon', color: '#8A8FBC' }, day: { name: 'sunny', color: '#DFA548' } } as const;
const Sky = ({ of, size }: { of: { rain: boolean; night: boolean }; size: number }) => { const { name, color } = SKY[of.rain ? 'rain' : of.night ? 'night' : 'day']; return <Ionicons name={name} size={size} color={color} />; };

/** The hours of the day side by side: when, what the sky does, how warm. `mark` tints the hours of a plan. */
export function HourlyWeather({ hours, mark, now = true }: { hours: Hour[]; mark?: { from: number; to: number }; now?: boolean }) {
  if (hours.length < 2) return null;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Saat saat hava">
    {hours.map((hour, i) => {
      const on = mark && hour.time >= mark.from && hour.time < mark.to, first = on && (!i || hour.time - 3600000 < mark.from) ? T.r(14) : 0, last = on && hour.time + 3600000 >= mark.to ? T.r(14) : 0, current = now && !i;
      return <View key={hour.time} accessible accessibilityLabel={`${hour.hour}:00, ${hour.temperature} derece${hour.rain ? ', yağışlı' : ''}`} style={{ width: CELL, alignItems: 'center', gap: 9, paddingVertical: 12, backgroundColor: on ? C.navActive : 'transparent', borderTopLeftRadius: first, borderBottomLeftRadius: first, borderTopRightRadius: last, borderBottomRightRadius: last }}>
        <Text style={{ color: current ? C.ink : C.muted, fontSize: 13, fontWeight: current ? '700' : '400', fontVariant: ['tabular-nums'] }}>{current ? 'Şimdi' : hour.hour === 0 ? 'Yarın' : `${String(hour.hour).padStart(2, '0')}:00`}</Text>
        <Sky of={hour} size={20} />
        <Text style={{ color: C.ink, fontSize: 18, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{hour.temperature}°</Text>
      </View>;
    })}
  </ScrollView>;
}

/** The rest of the day at one glance: up to four parts, evenly spread. Nothing when the whole day is alike. */
export function DayWeather({ hours, color = C.ink, soft = C.muted }: { hours: Hour[]; color?: string; soft?: string }) {
  const parts = dayParts(hours, 3);
  if (parts.length < 2 || isSteady(parts)) return null;
  return <View style={{ flexDirection: 'row' }}>{parts.map(part => <View key={part.from} accessible accessibilityLabel={`${part.name} ${part.temperature} derece${part.rain ? ', yağışlı' : ''}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
    <Sky of={part} size={22} />
    <View style={{ flex: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={{ color: soft, fontSize: 12 }}>{part.name}</Text><Text style={{ color, fontSize: 17, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{part.temperature}°</Text></View>
  </View>)}</View>;
}
