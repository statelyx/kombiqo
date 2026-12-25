import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import type { Garment } from './domain';
import { GarmentArt } from './garment-art';
import { StageBackdrop } from './stage-backdrop';
import { StageEngine } from './stage-engine';
import { C, T, Theme } from './theme';

type Mode = 'rack' | 'solo';
// Owns the drawing loop: it runs only while something moves, so a still wardrobe costs no battery.
function useStage(mode: Mode, items: Garment[], stage: Theme['stage'], paused: boolean, start = 0) {
  const [index, setIndex] = useState(start), [failed, setFailed] = useState(false);
  const engine = useRef<StageEngine>(undefined), request = useRef(0), last = useRef(0), asleep = useRef(paused);
  asleep.current = paused;
  const latest = useRef({ items, stage }); latest.current = { items, stage };
  const wake = useMemo(() => () => {
    if (request.current || !engine.current || asleep.current) return;
    last.current = 0;
    const draw = (time: number) => {
      request.current = 0;
      if (!engine.current || asleep.current || AppState.currentState === 'background') return;
      let moving = false;
      // An error in the drawing loop would otherwise close the app: show the plain view instead.
      try { moving = engine.current.frame(last.current ? (time - last.current) / 1000 : 1 / 60); } catch { engine.current.close(); engine.current = undefined; setFailed(true); }
      last.current = time;
      if (moving) request.current = requestAnimationFrame(draw);
    };
    request.current = requestAnimationFrame(draw);
  }, []);
  function create(gl: ExpoWebGLRenderingContext) {
    try {
      const made = new StageEngine(gl, mode, latest.current.stage);
      made.setItems(latest.current.items, start); made.onIndex = setIndex; made.onDirty = wake;
      engine.current = made;
      if (mode === 'rack') made.scroll = start + 1.4;
      void AccessibilityInfo.isReduceMotionEnabled().then(calm => { made.calm = calm; wake(); });
      wake();
    } catch { setFailed(true); }
  }
  useEffect(() => { engine.current?.setItems(items); setIndex(value => Math.max(0, Math.min(value, items.length - 1))); wake(); }, [items, wake]);
  useEffect(() => { engine.current?.setStage(stage); wake(); }, [stage, wake]);
  useEffect(() => { if (!paused) wake(); }, [paused, wake]);
  useEffect(() => {
    const active = AppState.addEventListener('change', state => { if (state === 'active') wake(); });
    const calm = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { if (engine.current) engine.current.calm = value; });
    return () => { active.remove(); calm.remove(); cancelAnimationFrame(request.current); request.current = 0; engine.current?.close(); engine.current = undefined; };
  }, []);
  const go = (next: number) => { engine.current?.go(next); wake(); };
  return { engine, index, failed, create, wake, go };
}

function Arrow({ icon, label, disabled, color, onPress }: { icon: 'chevron-back' | 'chevron-forward' | 'sync-outline' | 'close'; label: string; disabled?: boolean; color: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: color, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .25 : pressed ? .5 : 1 })}><Ionicons name={icon} size={20} color={color} /></Pressable>;
}

// The wardrobe as a line of hanging clothes. Swipe along it, tap a piece to take it in your hand.
export function WardrobeStage({ items, stage, paused, onOpen, onFail }: { items: Garment[]; stage: Theme['stage']; paused: boolean; onOpen: (item: Garment) => void; onFail: () => void }) {
  const { engine, index, failed, create, wake, go } = useStage('rack', items, stage, paused);
  const [width, setWidth] = useState(0), height = Math.round(Math.min(520, Math.max(400, width * 1.24)));
  const from = useRef(0), live = useRef({ width, height, items, onOpen }); live.current = { width, height, items, onOpen };
  useEffect(() => { if (failed) onFail(); }, [failed]);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderTerminationRequest: (_, g) => Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderGrant: () => { if (engine.current) from.current = engine.current.scroll; },
    onPanResponderMove: (_, g) => {
      const e = engine.current; if (!e || Math.abs(g.dx) < 6) return;
      e.dragging = true;
      const end = live.current.items.length - 1, raw = from.current - g.dx / (live.current.width * .46);
      e.scroll = raw < 0 ? raw * .35 : raw > end ? end + (raw - end) * .35 : raw; wake();
    },
    onPanResponderRelease: (event, g) => {
      const e = engine.current; if (!e) return;
      if (!e.dragging && Math.abs(g.dy) < 8) {
        const { locationX: x, locationY: y } = event.nativeEvent, hit = e.pick(x / live.current.width * 2 - 1, 1 - y / live.current.height * 2);
        if (hit) { if (hit.index === Math.round(e.scroll)) live.current.onOpen(live.current.items[hit.index]); else go(hit.index); }
      } else if (e.dragging) go(Math.round(Math.max(from.current - 3, Math.min(from.current + 3, e.scroll - g.vx * .9))));
      e.dragging = false; wake();
    },
    onPanResponderTerminate: () => { const e = engine.current; if (e) { e.dragging = false; go(Math.round(e.scroll)); } },
  }), []);
  const item = items[index];
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height, borderRadius: T.r(26), overflow: 'hidden', backgroundColor: stage.wall }}>
    <StageBackdrop stage={stage} width={width} height={height} />
    {width > 0 && !failed && <GLView style={StyleSheet.absoluteFill} onContextCreate={create} />}
    <View {...pan.panHandlers} style={StyleSheet.absoluteFill} accessible accessibilityRole="adjustable" accessibilityLabel="Askıdaki kıyafetlerin" accessibilityValue={{ text: item ? `${item.name}, ${index + 1} / ${items.length}` : '' }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]} onAccessibilityAction={({ nativeEvent }) => { if (nativeEvent.actionName === 'activate') { if (item) onOpen(item); } else go(index + (nativeEvent.actionName === 'increment' ? 1 : -1)); }} />
    {item && <View pointerEvents="none" style={{ position: 'absolute', left: 20, top: 18, right: '34%' }}>
      <Text style={{ color: stage.ink, fontSize: 11, letterSpacing: 1.4, fontWeight: '700', marginBottom: 5 }}>{item.category.toLocaleUpperCase('tr')}</Text>
      <Text numberOfLines={3} style={{ ...T.title(27), color: stage.ink }}>{item.name}</Text>
    </View>}
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Arrow icon="chevron-back" label="Önceki parça" color={stage.ink} disabled={index <= 0} onPress={() => go(index - 1)} />
      <Text style={{ color: stage.ink, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{index + 1} / {items.length}</Text>
      <Arrow icon="chevron-forward" label="Sonraki parça" color={stage.ink} disabled={index >= items.length - 1} onPress={() => go(index + 1)} />
    </View>
  </View>;
}

const between = (touches: { pageX: number; pageY: number }[]) => Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
// One piece, large. Pull the fabric, turn it from the empty area below, pinch to look closer.
export function GarmentStage({ item, items, stage, onClose, onEdit, onCombine }: { item: Garment; items: Garment[]; stage: Theme['stage']; onClose: () => void; onEdit: (item: Garment) => void; onCombine: (item: Garment) => void }) {
  const { engine, index, failed, create, wake, go } = useStage('solo', items, stage, false, Math.max(0, items.findIndex(entry => entry.id === item.id)));
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const live = useRef(area); live.current = area;
  const held = useRef<{ u: number; v: number } | undefined>(undefined), base = useRef({ spin: 0, zoom: 1, pinch: 0 });
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: event => {
      const e = engine.current; if (!e) return;
      const { locationX: x, locationY: y } = event.nativeEvent;
      held.current = e.pick(x / live.current.width * 2 - 1, 1 - y / live.current.height * 2);
      base.current = { spin: e.spinGoal, zoom: e.zoom, pinch: 0 };
    },
    onPanResponderMove: (event, g) => {
      const e = engine.current; if (!e) return;
      const { touches } = event.nativeEvent;
      if (touches.length > 1) {
        e.grab = undefined; held.current = undefined;
        if (!base.current.pinch) base.current = { ...base.current, pinch: between(touches), zoom: e.zoom };
        e.zoom = Math.max(1, Math.min(2.6, base.current.zoom * between(touches) / base.current.pinch));
      } else if (held.current) {
        const unit = 2 / live.current.width / e.zoom, x = g.dx * unit, y = -g.dy * unit, far = Math.hypot(x, y), soft = far > 0 ? Math.min(far, .75 * (1 - Math.exp(-far / .75))) / far : 0;
        e.grab = { ...held.current, pull: { x: x * soft, y: y * soft, z: Math.min(.3, far * .45) } };
      } else if (!base.current.pinch) e.spinGoal = base.current.spin + g.dx / live.current.width * Math.PI * 1.4;
      wake();
    },
    onPanResponderRelease: (_, g) => {
      const e = engine.current; if (!e) return;
      // Settle on the front or the back, whichever the turn was heading to.
      if (!held.current && !base.current.pinch) e.spinGoal = Math.round((e.spinGoal + g.vx * .9) / Math.PI) * Math.PI;
      e.grab = undefined; held.current = undefined; wake();
    },
    onPanResponderTerminate: () => { const e = engine.current; if (e) { e.grab = undefined; e.spinGoal = Math.round(e.spinGoal / Math.PI) * Math.PI; wake(); } },
  }), []);
  const [plain, setPlain] = useState<number>();
  const at = failed ? plain ?? index : index, current = items[at] ?? item;
  function show(next: number) { const e = engine.current; if (failed) setPlain(next); if (e) { e.zoom = 1; e.spinGoal = Math.round(e.spinGoal / Math.PI / 2) * Math.PI * 2; } go(next); }
  return <Modal visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: stage.wall }} onLayout={event => setArea(event.nativeEvent.layout)}>
    <StageBackdrop stage={stage} width={area.width} height={area.height} horizon={.68} />
    {failed && <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingBottom: 170 }]}><GarmentArt item={current} size={230} hanger /></View>}
    {area.width > 0 && !failed && <GLView style={StyleSheet.absoluteFill} onContextCreate={create} />}
    <View {...pan.panHandlers} style={StyleSheet.absoluteFill} accessible accessibilityLabel={`${current.name}, ${current.colorName}, ${current.fit} kesim`} />
    <View pointerEvents="box-none" style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, justifyContent: 'space-between', width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 18 }}>
        <Arrow icon="close" label="Kapat" color={stage.ink} onPress={onClose} />
        <Arrow icon="sync-outline" label="Ön ve arka yüzü çevir" color={stage.ink} onPress={() => { if (engine.current) { engine.current.spinGoal += Math.PI; wake(); } }} />
      </View>
      <View pointerEvents="box-none" style={{ padding: 18, gap: 14 }}>
        <View pointerEvents="none" style={{ alignItems: 'center' }}><Text style={{ ...T.title(26), color: stage.ink, textAlign: 'center' }}>{current.name}</Text><Text style={{ color: stage.ink, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{[current.brand, current.colorName, `${current.fit} kesim`, current.similar ? 'Benzer görsel' : '', current.wearCount ? `${current.wearCount} kez giydin` : ''].filter(Boolean).join(' · ')}</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Arrow icon="chevron-back" label="Önceki parça" color={stage.ink} disabled={at <= 0} onPress={() => show(at - 1)} />
          <Pressable accessibilityRole="button" onPress={() => onCombine(current)} style={({ pressed }) => ({ flex: 1, minHeight: 50, borderRadius: T.r(25), backgroundColor: stage.ink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, opacity: pressed ? .8 : 1 })}><Text style={{ color: stage.wall, fontSize: 14, fontWeight: '700' }}>Bununla kombin yap</Text></Pressable>
          <Arrow icon="chevron-forward" label="Sonraki parça" color={stage.ink} disabled={at >= items.length - 1} onPress={() => show(at + 1)} />
        </View>
        <Pressable accessibilityRole="button" onPress={() => onEdit(current)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: stage.ink, fontSize: 13, fontWeight: '600' }}>Bilgilerini düzenle</Text></Pressable>
      </View>
    </View>
  </View></Modal>;
}
