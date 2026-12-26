import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafePage } from './safe-page';
import { C, T, themed } from './theme';
import { useSwitch } from './use-ahead';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** The title of a tab. What belongs to the whole tab, such as adding, sits on its right. */
export function PageHead({ kicker, title, children }: { kicker?: string; title: string; children?: React.ReactNode }) {
  const narrow = useWindowDimensions().width < 350;
  // One word never breaks in two: it gets smaller instead, also with large text on the phone.
  return <View style={s.head}><View style={{ flex: 1 }}>{!!kicker && <Text style={s.kicker}>{kicker}</Text>}<Text accessibilityRole="header" numberOfLines={title.includes(' ') ? undefined : 1} adjustsFontSizeToFit={!title.includes(' ')} style={[T.title(narrow ? 27 : 34), { color: C.ink }]}>{title}</Text></View>{children}</View>;
}
export function RoundButton({ icon, label, onPress, filled = false, count = 0 }: { icon: IconName; label: string; onPress: () => void; filled?: boolean; /** Shown as a small number on its corner. */ count?: number }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [s.round, filled && { backgroundColor: C.coral, borderColor: C.coral }, pressed && { opacity: .7 }]}><Ionicons name={icon} size={filled ? 25 : 20} color={filled ? C.white : C.ink} />{count > 0 && <View style={s.count}><Text style={s.countText}>{count}</Text></View>}</Pressable>;
}
/** The parts of a tab. */
export function Segments<V extends string>({ options, value, onChange }: { options: readonly V[]; value: V; onChange: (value: V) => void }) {
  const [shown, choose] = useSwitch(value, onChange);
  return <View accessibilityRole="tablist" style={s.segments}>{options.map(option => <Pressable key={option} accessibilityRole="tab" accessibilityState={{ selected: shown === option }} onPress={() => choose(option)} style={[s.segment, shown === option && s.segmentOn]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.8} style={[s.segmentText, shown === option && { color: C.ink, fontWeight: '600' }]}>{option}</Text></Pressable>)}</View>;
}
export function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <View style={{ marginTop: 30 }}><Text accessibilityRole="header" style={[T.title(23), { color: C.ink, marginBottom: note ? 2 : 8 }]}>{title}</Text>{!!note && <Text style={[s.muted, { marginBottom: 10 }]}>{note}</Text>}{children}</View>;
}
/** One line of a list: opens something when pressed, and may carry a single quick action on its right. */
export function Line({ icon, title, detail, action, actionLabel, onAction, onPress, last = false, tile, children }: { icon?: IconName; /** A picture of its own instead of an icon. */ tile?: React.ReactNode; title: string; detail?: string; action?: string; actionLabel?: string; onAction?: () => void; onPress?: () => void; last?: boolean; children?: React.ReactNode }) {
  return <View style={[s.line, last && { borderBottomWidth: 0 }]}>
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={[title, detail].filter(Boolean).join('. ')} disabled={!onPress} onPress={onPress} style={({ pressed }) => [s.lineMain, pressed && { opacity: .6 }]}>
      {tile}{icon && <View style={s.tile}><Ionicons name={icon} size={19} color={C.coral} /></View>}
      <View style={{ flex: 1 }}><Text style={s.lineTitle}>{title}</Text>{!!detail && <Text style={s.muted}>{detail}</Text>}</View>
      {!action && !children && onPress && <Ionicons name="chevron-forward" size={17} color={C.muted} />}
    </Pressable>
    {action && <Pressable accessibilityRole="button" accessibilityLabel={actionLabel ?? action} onPress={onAction} hitSlop={6} style={({ pressed }) => [s.lineAction, pressed && { opacity: .6 }]}><Text style={s.link}>{action}</Text></Pressable>}
    {children}
  </View>;
}
export function Big({ label, icon, onPress, secondary = false, disabled = false, flex }: { label: string; icon?: IconName; onPress: () => void; secondary?: boolean; disabled?: boolean; flex?: number }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.big, secondary && s.bigSecondary, { flex, opacity: disabled ? .45 : pressed ? .75 : 1 }]}>{icon && <Ionicons name={icon} size={18} color={secondary ? C.ink : C.white} />}<Text style={[s.bigText, secondary && { color: C.ink }]}>{label}</Text></Pressable>;
}
/** A full page above the tabs, closed from its top left corner. */
export function FullPage({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage>
    <View style={s.bar}><RoundButton icon="chevron-back" label="Geri dön" onPress={onClose} /><Text accessibilityRole="header" numberOfLines={1} style={[T.title(23), { color: C.ink, flex: 1 }]}>{title}</Text></View>
    <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={s.pageBody}>{children}</ScrollView>{footer}
  </SafePage></Modal>;
}
/** A short choice that slides over the current page. */
export function BottomSheet({ title, note, onClose, children }: { title: string; note?: string; onClose: () => void; children: React.ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'flex-end' }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Kapat" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim }]} />
    <View style={[s.sheet, { paddingBottom: Math.max(22, bottom + 8) }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text accessibilityRole="header" style={[T.title(25), { color: C.ink, flex: 1 }]}>{title}</Text><RoundButton icon="close" label="Vazgeç" onPress={onClose} /></View>{!!note && <Text style={s.muted}>{note}</Text>}{children}</View>
  </View></Modal>;
}

export const s = themed(() => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 50 }, kicker: { color: C.muted, fontSize: 14, lineHeight: 20 },
  round: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', right: -4, top: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.coral, alignItems: 'center', justifyContent: 'center' }, countText: { color: C.white, fontSize: 12, lineHeight: 16, fontWeight: '700' },
  segments: { flexDirection: 'row', backgroundColor: C.panel, borderRadius: T.r(16), padding: 4, marginTop: 16, marginBottom: 14 }, segment: { flex: 1, minHeight: 42, borderRadius: T.r(12), alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }, segmentOn: { backgroundColor: C.bg }, segmentText: { color: C.muted, fontSize: 14, fontWeight: '500' },
  line: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line }, lineMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 64, paddingVertical: 10 }, lineTitle: { color: C.ink, fontSize: 15, lineHeight: 21, fontWeight: '500' }, lineAction: { minHeight: 48, justifyContent: 'center', paddingLeft: 14 },
  tile: { width: 40, height: 40, borderRadius: T.r(13), backgroundColor: C.navActive, alignItems: 'center', justifyContent: 'center' },
  link: { color: C.coral, fontSize: 14, fontWeight: '600' }, muted: { color: C.muted, fontSize: 13, lineHeight: 19 }, text: { color: C.ink, fontSize: 15, lineHeight: 21 },
  big: { minHeight: 50, borderRadius: T.r(15), paddingHorizontal: 16, backgroundColor: C.ink, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }, bigSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.rail }, bigText: { color: C.white, fontSize: 15, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 8, width: '100%', maxWidth: 700, alignSelf: 'center' }, pageBody: { padding: 22, paddingTop: 10, paddingBottom: 40, width: '100%', maxWidth: 700, alignSelf: 'center' },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 20, gap: 12, width: '100%', maxWidth: 700, alignSelf: 'center' },
  panel: { backgroundColor: C.panel, borderRadius: T.r(20), padding: 16 }, input: { minHeight: 52, borderWidth: 1, borderColor: C.line, borderRadius: T.r(13), paddingHorizontal: 15, paddingVertical: 12, color: C.ink, fontSize: 16, backgroundColor: C.bg }, label: { color: C.green, fontSize: 13, lineHeight: 19, marginTop: 14, marginBottom: 6 },
}));
