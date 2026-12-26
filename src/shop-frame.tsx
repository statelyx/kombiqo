import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { setShopGuided, shopGuided } from './greeted';
import { C, T, themed } from './theme';

const clear = (hex: string, share: number) => `${hex}${Math.round(share * 255).toString(16).padStart(2, '0')}`;
/**
 * The frame around a shop's page: the page is a card in the app's own colours that fades in once it has something to show,
 * and the app's panel floats over its lower edge.
 */
export function ShopFrame({ loading, page, panel, guide }: { loading: boolean; page: React.ReactNode; panel: React.ReactNode; guide?: string }) {
  const shown = useRef(new Animated.Value(0)).current, run = useRef(new Animated.Value(0)).current, [wide, setWide] = useState(0), [ready, setReady] = useState(false), [foot, setFoot] = useState(0);
  useEffect(() => { if (loading || ready) return; setReady(true); Animated.timing(shown, { toValue: 1, duration: 260, useNativeDriver: true }).start(); }, [loading]);
  useEffect(() => {
    if (!loading) return;
    run.setValue(0);
    const loop = Animated.loop(Animated.timing(run, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    loop.start(); return () => loop.stop();
  }, [loading, run]);
  return <View style={{ flex: 1 }}>
    <View style={[s.card, { marginBottom: Math.max(0, foot - LAP) }]} onLayout={event => setWide(event.nativeEvent.layout.width)}>
      <Animated.View style={{ flex: 1, opacity: shown }}>{page}</Animated.View>
      {loading && <View pointerEvents="none" style={s.track}><Animated.View style={[s.run, { width: wide * .35, transform: [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [-wide * .35, wide] }) }] }]} /></View>}
    </View>
    <View pointerEvents="box-none" style={s.over} onLayout={event => setFoot(event.nativeEvent.layout.height)}>
      {!!guide && <Guide text={guide} />}
      <View accessibilityLiveRegion="polite" style={s.panel}>{panel}</View>
    </View>
  </View>;
}
// How far the panel lies over the page.
const LAP = 26;
/** Shows once where a product is added, with an arrow to the button below it. */
function Guide({ text }: { text: string }) {
  const [open, setOpen] = useState(false), bob = useRef(new Animated.Value(0)).current;
  useEffect(() => { let active = true; void shopGuided().then(seen => { if (active) setOpen(!seen); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!open) return;
    let active = true; const loop = Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: 1, duration: 520, useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: 520, useNativeDriver: true })]));
    void AccessibilityInfo.isReduceMotionEnabled().then(calm => { if (active && !calm) loop.start(); });
    return () => { active = false; loop.stop(); };
  }, [open, bob]);
  if (!open) return null;
  return <View style={s.guide}>
    <View style={s.bubble}><Text style={s.guideText}>{text}</Text><Pressable accessibilityRole="button" hitSlop={8} onPress={() => { setOpen(false); void setShopGuided(); }} style={s.guideButton}><Text style={s.guideAction}>Anladım</Text></Pressable></View>
    <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }) }] }}><Ionicons name="arrow-down" size={30} color={C.coral} style={s.arrow} /></Animated.View>
  </View>;
}
const s = themed(() => StyleSheet.create({
  card: { flex: 1, marginHorizontal: 10, borderTopLeftRadius: T.r(24), borderTopRightRadius: T.r(24), borderWidth: 1, borderBottomWidth: 0, borderColor: C.line, backgroundColor: C.panel, overflow: 'hidden' },
  track: { position: 'absolute', left: 0, right: 0, top: 0, height: 3, overflow: 'hidden', backgroundColor: clear(C.coral, .18) }, run: { height: 3, borderRadius: 2, backgroundColor: C.coral },
  over: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', maxWidth: 700, alignSelf: 'center' },
  panel: { marginHorizontal: 10, marginBottom: 6, padding: 12, gap: 10, borderRadius: T.r(24), borderWidth: 1, borderColor: C.line, backgroundColor: clear(C.bg, .93), shadowColor: '#000000', shadowOpacity: .18, shadowRadius: 18, shadowOffset: { width: 0, height: 6 } },
  guide: { alignItems: 'center', gap: 4, marginHorizontal: 28, marginBottom: 6 }, bubble: { backgroundColor: C.ink, borderRadius: T.r(18), paddingHorizontal: 18, paddingVertical: 14, gap: 8 }, guideText: { color: C.white, fontSize: 15, lineHeight: 22 }, guideButton: { alignSelf: 'flex-end', minHeight: 30, justifyContent: 'center' }, guideAction: { color: C.white, fontSize: 15, fontWeight: '700', textDecorationLine: 'underline' }, arrow: { textShadowColor: '#FFFFFF', textShadowRadius: 6 },
}));
