import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tick } from './feel';
import { C, T } from './theme';
import { tr } from './wellness';

const GAP = 11, TALL = 84;
/** The place on the tape for a value, and the value at a place. Pure, so that no rounding can drift. */
export const placeOf = (value: number, low: number, step: number) => Math.round((value - low) / step) * GAP;
export const valueAt = (place: number, low: number, high: number, step: number) => Math.min(high, Math.max(low, Math.round((low + Math.round(place / GAP) * step) * 10) / 10));

// Ten strokes and their number. A long tape is made of many small pictures instead of one the phone could not hold.
const Stretch = React.memo(function Stretch({ label, ink }: { label: string; ink: string }) {
  const stroke = (from: number, to: number, long: number, thick: number, opacity: number) => <Path d={Array.from({ length: to - from }, (_, i) => `M${(from + i) * GAP + GAP / 2} 0V${long}`).join('')} stroke={ink} strokeWidth={thick} strokeOpacity={opacity} />;
  return <View style={{ width: GAP * 10, height: TALL }}><Svg width={GAP * 10} height={TALL} style={{ position: 'absolute' }}>{stroke(1, 5, 14, 1, .5)}{stroke(6, 10, 14, 1, .5)}{stroke(5, 6, 22, 1.2, .7)}{stroke(0, 1, 32, 1.8, .95)}</Svg>
    <Text allowFontScaling={false} style={{ position: 'absolute', left: GAP / 2 - 30, top: 42, width: 60, textAlign: 'center', fontSize: 15, fontWeight: '600', color: ink }}>{label}</Text></View>;
});

/** A tailor's tape that is pulled under a fixed mark. */
export function Tape({ label, unit, value, low, high, step, onChange }: { label: string; unit: string; value: number; low: number; high: number; step: number; onChange: (value: number) => void }) {
  const [width, setWidth] = useState(0), [first] = useState(() => placeOf(value, low, step)), scroll = useRef<ScrollView>(null), last = useRef(value), said = useRef(0), ready = useRef(false);
  const marks = useMemo(() => Array.from({ length: Math.floor((high - low) / (step * 10)) + 1 }, (_, i) => tr(low + i * step * 10)), [low, high, step]);
  useEffect(() => { if (!width) return; scroll.current?.scrollTo({ x: placeOf(last.current, low, step), animated: false }); const timer = setTimeout(() => { ready.current = true; }, 80); return () => clearTimeout(timer); }, [width]);
  function move({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!ready.current) return;
    const next = valueAt(nativeEvent.contentOffset.x, low, high, step);
    if (placeOf(next, low, step) === placeOf(last.current, low, step)) return;
    last.current = next; onChange(next);
    // A fast pull would otherwise turn the ticks into one long buzz.
    if (Date.now() - said.current > 45) { said.current = Date.now(); tick(); }
  }
  const nudge = (by: number) => { const next = Math.min(high, Math.max(low, last.current + by * step)); last.current = next; onChange(next); scroll.current?.scrollTo({ x: placeOf(next, low, step), animated: false }); };
  return <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: `${tr(value)} ${unit}` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={({ nativeEvent }) => nudge(nativeEvent.actionName === 'increment' ? 1 : -1)}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 24, marginBottom: 10 }}><Text style={{ color: C.muted, fontSize: 15, lineHeight: 30 }}>{label}</Text><Text allowFontScaling={false} style={[T.title(44), { color: C.ink, fontVariant: ['tabular-nums'] }]}>{tr(value)}<Text style={{ fontFamily: undefined, fontSize: 17, letterSpacing: 0, color: C.muted }}> {unit}</Text></Text></View>
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height: TALL, backgroundColor: C.panel, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
      {width > 0 && <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} snapToInterval={GAP} decelerationRate="normal" scrollEventThrottle={16} onScroll={move} contentOffset={{ x: first, y: 0 }} contentContainerStyle={{ paddingLeft: width / 2 - GAP / 2, width: width + placeOf(high, low, step) }}>{marks.map(mark => <Stretch key={mark} label={mark} ink={C.ink} />)}</ScrollView>}
      <View pointerEvents="none" style={{ position: 'absolute', left: width / 2 - 1.5, top: 0, width: 3, height: 40, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: C.coral }} />
    </View>
  </View>;
}
