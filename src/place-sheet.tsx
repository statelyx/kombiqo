import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData, Outfit } from './domain';
import { plansOn, turkeyDate } from './day-planner';
import { weekFrom } from './wellness';
import { BottomSheet, Big, s } from './page-ui';
import { C, T } from './theme';

const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const dayName = (date: string) => DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
export const dayLabel = (date: string, today = turkeyDate()) => date === today ? 'Bugün' : date === weekFrom(today)[1] ? 'Yarın' : new Date(`${date}T12:00:00Z`).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The next seven days in a row. A dot marks the days that already hold a plan. */
export function WeekStrip({ data, value, onChange }: { data: AppData; value?: string; onChange: (date: string) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, flexGrow: 1 }}>{weekFrom(turkeyDate()).map(date => { const on = value === date, busy = plansOn(data, date).length > 0; return <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${dayLabel(date)}${busy ? ', planın var' : ''}`} onPress={() => onChange(date)} style={{ flex: 1, minWidth: 43, alignItems: 'center', paddingVertical: 9, borderRadius: T.r(14), backgroundColor: on ? C.ink : C.panel }}>
    <Text style={{ fontSize: 12, color: on ? C.white : C.muted }}>{dayName(date)}</Text><Text style={{ ...T.title(19), color: on ? C.white : C.ink }}>{Number(date.slice(8))}</Text><View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: busy ? on ? C.white : C.coral : 'transparent' }} />
  </Pressable>; })}</ScrollView>;
}

/** Puts an outfit on one of the next seven days, on its own or into a plan of that day. */
export function PlaceSheet({ data, onClose, onPlace }: { data: AppData; outfit: Outfit; onClose: () => void; onPlace: (date: string, planId?: string) => void }) {
  const [date, setDate] = useState(turkeyDate()), [planId, setPlanId] = useState<string>();
  const plans = plansOn(data, date).filter(plan => plan.id !== `gun-${date}`);
  return <BottomSheet title="Hangi güne?" onClose={onClose}>
    <WeekStrip data={data} value={date} onChange={next => { setDate(next); setPlanId(undefined); }} />
    {plans.length > 0 && <View accessibilityRole="radiogroup">{[undefined, ...plans].map(plan => { const on = planId === plan?.id; return <Pressable key={plan?.id ?? 'day'} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPlanId(plan?.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 }}><Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={23} color={on ? C.coral : C.rail} /><Text style={[s.text, { flex: 1 }]}>{plan ? `${plan.time} ${plan.title}` : 'Bütün gün'}</Text></Pressable>; })}</View>}
    <Big label={`${dayLabel(date)} için seç`} icon="checkmark" onPress={() => onPlace(date, planId)} />
  </BottomSheet>;
}
