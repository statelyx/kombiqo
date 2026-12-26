import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GLView, ExpoWebGLRenderingContext } from 'expo-gl';
import type { Garment } from './domain';
import { landing, PER_PIECE } from './glide';
import { GarmentArt } from './garment-art';
import { kindOf } from './kinds';
import { StageBackdrop } from './stage-backdrop';
import { rowNote } from './studio';
import { stands } from './stage-art';
import { StageEngine } from './stage-engine';
import { T, Theme } from './theme';

type Mode = 'rack' | 'solo';
// Owns the drawing loop: it runs only while something moves, so a still wardrobe costs no battery.
function useStage(mode: Mode, items: Garment[], stage: Theme['stage'], paused: boolean, start = 0, entry?: number, onShift?: (by: number) => void, tagged?: ReadonlySet<string>) {
  const [index, setIndex] = useState(start), [failed, setFailed] = useState(false);
  const engine = useRef<StageEngine>(undefined), request = useRef(0), last = useRef(0), asleep = useRef(paused);
  asleep.current = paused;
  // Where to go once the stage is ready.
  const wanted = useRef<number>(undefined);
  const shifted = useRef(onShift); shifted.current = onShift;
  const place = useRef(entry); place.current = entry;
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
      made.setItems(latest.current.items, start); made.onIndex = setIndex; made.onDirty = wake; made.entry = place.current;
      if (tagged) made.tagged = tagged; made.onShift = by => shifted.current?.(by);
      engine.current = made;
      if (wanted.current !== undefined) made.put(wanted.current);
      void AccessibilityInfo.isReduceMotionEnabled().then(calm => { made.calm = calm; wake(); });
      wake();
    } catch { setFailed(true); }
  }
  // Before anything is painted, so the name never belongs to another piece than the one in front.
  useLayoutEffect(() => { const front = engine.current?.setItems(items); setIndex(value => front ?? Math.max(0, Math.min(value, items.length - 1))); wake(); }, [items, wake]);
  useEffect(() => { engine.current?.setStage(stage); wake(); }, [stage, wake]);
  useEffect(() => { if (!paused) wake(); }, [paused, wake]);
  useEffect(() => {
    const active = AppState.addEventListener('change', state => { if (state === 'active') wake(); });
    const calm = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { if (engine.current) engine.current.calm = value; });
    return () => { active.remove(); calm.remove(); cancelAnimationFrame(request.current); request.current = 0; engine.current?.close(); engine.current = undefined; };
  }, []);
  useEffect(() => { if (engine.current) { engine.current.entry = entry; wake(); } }, [entry, wake]);
  useEffect(() => { if (engine.current && tagged) { engine.current.tagged = tagged; wake(); } }, [tagged, wake]);
  const go = (next: number) => { if (engine.current) engine.current.go(next); else wanted.current = next; wake(); };
  /** Shows a piece at once. */
  const put = (next: number) => { if (engine.current) engine.current.put(next); else wanted.current = next; wake(); };
  return { engine, index, failed, create, wake, go, put };
}

function Arrow({ icon, label, disabled, color, onPress }: { icon: 'chevron-back' | 'chevron-forward' | 'sync-outline' | 'expand-outline'; label: string; disabled?: boolean; color: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: color, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .25 : pressed ? .5 : 1 })}><Ionicons name={icon} size={20} color={color} /></Pressable>;
}

type RackProps = {
  items: Garment[]; stage: Theme['stage']; paused: boolean; onOpen: (item: Garment) => void; onFail: () => void;
  /** Brings this piece forward, e.g. one that was just added or picked from a list. */
  focus?: string; onFocused?: () => void; onIndex?: (index: number) => void;
  /** The piece that was last in front, kept by the page: the row opens there and returns to it when it is uncovered again. */
  at?: { current: string | undefined };
  /** Pieces that are new in the wardrobe: they carry a tag. */
  tagged?: ReadonlySet<string>;
  /** Fills the screen instead of a card. `inset` is the part covered by the page's own bars. */
  full?: { height: number; top: number; bottom: number }; onFull?: () => void;
  /** The page around the stage: held while a finger is on it, moved along when that finger goes up or down. */
  page?: { hold: (holding: boolean) => void; drag: (dy: number, speed?: number) => void };
};
// The wardrobe as a line of hanging clothes. Swipe along it, tap a piece to take it in your hand.
export function WardrobeStage({ items, stage, paused, onOpen, onFail, focus, onFocused, onIndex, at, tagged, full, onFull, page }: RackProps) {
  const from = useRef(0), placeOf = (id?: string) => id ? items.findIndex(item => item.id === id) : -1;
  const { engine, index, failed, create, wake, go, put } = useStage('rack', items, stage, paused, Math.max(0, placeOf(focus ?? at?.current)), full && (full.top + 104) / full.height, by => { from.current += by; }, tagged);
  const [width, setWidth] = useState(0), height = full?.height ?? Math.round(Math.min(520, Math.max(400, width * 1.24)));
  const began = useRef(0), way = useRef<'x' | 'y' | undefined>(undefined), live = useRef({ width, height, items, onOpen, page }); live.current = { width, height, items, onOpen, page };
  useEffect(() => { if (failed) onFail(); }, [failed]);
  // The page around follows once the row slows down; redrawing it at every piece would cost frames.
  useEffect(() => { const wait = setTimeout(() => onIndex?.(index), 160); return () => clearTimeout(wait); }, [index]);
  const room = useMemo(() => <StageBackdrop stage={stage} width={width} height={height} horizon={full ? .7 : .66} />, [stage, width, height, !!full]);
  // Nearby pieces come forward; the way to a far one would be a blur of everything in between.
  useEffect(() => { const next = placeOf(focus); if (next >= 0) { if (Math.abs(next - (engine.current?.scroll ?? next)) > 3) put(next); else go(next); if (at) at.current = focus; } if (focus) onFocused?.(); }, [focus, items]);
  const covered = useRef(paused);
  useEffect(() => { if (covered.current && !paused) { const next = placeOf(at?.current); if (next >= 0 && next !== index) put(next); } covered.current = paused; }, [paused]);
  useEffect(() => { if (at && !paused) at.current = items[index]?.id; }, [index, items, paused]);
  const pan = useMemo(() => {
    const leave = () => { live.current.page?.hold(false); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { way.current = undefined; live.current.page?.hold(true); if (engine.current) from.current = engine.current.scroll; },
      onPanResponderMove: (_, g) => {
        // The first few points decide: along the line, or the page itself. It never does both.
        if (!way.current) { if (Math.hypot(g.dx, g.dy) < 7) return; way.current = Math.abs(g.dy) > Math.abs(g.dx) * 1.2 ? 'y' : 'x'; began.current = g.dx; if (engine.current) from.current = engine.current.scroll; }
        if (way.current === 'y') { live.current.page?.drag(g.dy); return; }
        const e = engine.current; if (!e) return;
        const end = live.current.items.length - 1, raw = from.current - (g.dx - began.current) / (live.current.width * PER_PIECE);
        e.glide.drag(raw < 0 ? raw * .35 : raw > end ? end + (raw - end) * .35 : raw); wake();
      },
      onPanResponderRelease: (event, g) => {
        leave();
        if (way.current === 'y') { live.current.page?.drag(g.dy, g.vy); return; }
        const e = engine.current; if (!e) return;
        if (!way.current) {
          const { locationX: x, locationY: y } = event.nativeEvent, hit = e.pick(x / live.current.width * 2 - 1, 1 - y / live.current.height * 2);
          if (hit) { if (hit.index === Math.round(e.scroll)) live.current.onOpen(live.current.items[hit.index]); else go(hit.index); }
        } else {
          const speed = -g.vx * 1000 / (live.current.width * PER_PIECE);
          go(landing(e.scroll, speed, live.current.items.length - 1)); e.glide.release(speed);
        }
        wake();
      },
      onPanResponderTerminate: () => { leave(); const e = engine.current; if (e) { e.glide.release(0); go(Math.round(e.scroll)); } },
    });
  }, []);
  const item = items[index];
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height, borderRadius: full ? 0 : T.r(26), overflow: 'hidden', backgroundColor: stage.wall }}>
    {room}
    {width > 0 && !failed && <GLView style={StyleSheet.absoluteFill} onContextCreate={create} />}
    <View {...pan.panHandlers} style={StyleSheet.absoluteFill} accessible accessibilityRole="adjustable" accessibilityLabel="Askıdaki kıyafetlerin" accessibilityValue={{ text: item ? `${item.name}${tagged?.has(item.id) ? ', yeni' : ''}, ${index + 1} / ${items.length}` : '' }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]} onAccessibilityAction={({ nativeEvent }) => { if (nativeEvent.actionName === 'activate') { if (item) onOpen(item); } else go(index + (nativeEvent.actionName === 'increment' ? 1 : -1)); }} />
    {item && <View pointerEvents="none" style={{ position: 'absolute', left: 20, top: 18 + (full?.top ?? 0), right: full ? 20 : '34%' }}>
      <Text style={{ color: stage.ink, fontSize: 11, letterSpacing: 1.4, fontWeight: '700', marginBottom: 5 }}>{item.wanted ? 'ALMAK İSTİYORUM' : (item.category === 'Dış giyim' ? kindOf(item) : item.category).toLocaleUpperCase('tr')}</Text>
      <Text numberOfLines={full ? 1 : 2} adjustsFontSizeToFit={!!full} minimumFontScale={.7} style={{ ...T.title(27), color: stage.ink }}>{item.name}</Text>
      {!!rowNote(item) && <Text style={{ color: stage.ink, fontSize: 13, lineHeight: 18, marginTop: 4, opacity: .75 }}>{rowNote(item)}</Text>}
    </View>}
    {onFull && <View pointerEvents="box-none" style={{ position: 'absolute', right: 14, top: 14 }}><Arrow icon="expand-outline" label="Gardırobu tam ekran aç" color={stage.ink} onPress={onFull} /></View>}
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 14 + (full?.bottom ?? 0), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Arrow icon="chevron-back" label="Önceki parça" color={stage.ink} disabled={index <= 0} onPress={() => go(index - 1)} />
      <Text style={{ color: stage.ink, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{index + 1} / {items.length}</Text>
      <Arrow icon="chevron-forward" label="Sonraki parça" color={stage.ink} disabled={index >= items.length - 1} onPress={() => go(index + 1)} />
    </View>
  </View>;
}

// How far a solid piece turns: beyond this the picture has nothing left to show.
export const TURN = .5, TILT = .22;
const eased = (value: number, limit: number) => limit * Math.tanh(value / limit);
const between = (touches: { pageX: number; pageY: number }[]) => Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
// One piece, large. Pull the fabric, turn it from the empty area below, pinch to look closer.
export function GarmentStage({ item, items, stage, height, onShow, onHold }: { item: Garment; items: Garment[]; stage: Theme['stage']; height: number; onShow: (item: Garment) => void; onHold: (holding: boolean) => void }) {
  const { engine, index, failed, create, wake, go } = useStage('solo', items, stage, false, Math.max(0, items.findIndex(entry => entry.id === item.id)));
  const [area, setArea] = useState({ width: 0, height: 0 });
  const live = useRef(area); live.current = area;
  // The page around the stage must not scroll while a finger is on the fabric.
  const holding = useRef(onHold); holding.current = onHold;
  const tour = useRef<ReturnType<typeof setTimeout>[]>([]), solid = useRef(false);
  const stopTour = () => { tour.current.forEach(clearTimeout); tour.current = []; };
  /** Looks at a solid piece from both sides and comes back to the front. */
  const lookAround = () => { stopTour(); [TURN * .9, -TURN * .9, 0].forEach((goal, i) => tour.current.push(setTimeout(() => { if (engine.current) { engine.current.spinGoal = goal; wake(); } }, i * 620))); };
  useEffect(() => stopTour, []);
  // A piece with a body shows it once by itself, so the person knows it can be turned.
  const shown = items[index]?.id;
  useEffect(() => { tour.current.push(setTimeout(() => { const e = engine.current; if (e && !e.calm && e.spinGoal === 0 && e.solid(Math.round(e.goal))) lookAround(); }, 1100)); return stopTour; }, [shown]);
  const held = useRef<{ u: number; v: number } | undefined>(undefined), base = useRef({ spin: 0, zoom: 1, pinch: 0 });
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: event => {
      holding.current(true);
      const e = engine.current; if (!e) return;
      const { locationX: x, locationY: y } = event.nativeEvent;
      stopTour(); solid.current = e.solid(Math.round(e.goal));
      held.current = solid.current ? undefined : e.pick(x / live.current.width * 2 - 1, 1 - y / live.current.height * 2);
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
      } else if (!base.current.pinch && solid.current) { e.spinGoal = eased(g.dx / live.current.width * 1.9, TURN); e.tiltGoal = eased(g.dy / live.current.height * 1.1, TILT); }
      else if (!base.current.pinch) e.spinGoal = base.current.spin + g.dx / live.current.width * Math.PI * 1.4;
      wake();
    },
    onPanResponderRelease: (_, g) => {
      holding.current(false);
      const e = engine.current; if (!e) return;
      if (solid.current) { e.spinGoal = 0; e.tiltGoal = 0; wake(); return; }
      // Settle on the front or the back, whichever the turn was heading to.
      if (!held.current && !base.current.pinch) e.spinGoal = Math.round((e.spinGoal + g.vx * .9) / Math.PI) * Math.PI;
      e.grab = undefined; held.current = undefined; wake();
    },
    onPanResponderTerminate: () => { holding.current(false); const e = engine.current; if (e) { e.grab = undefined; e.tiltGoal = 0; e.spinGoal = solid.current ? 0 : Math.round(e.spinGoal / Math.PI) * Math.PI; wake(); } },
  }), []);
  const [plain, setPlain] = useState<number>();
  const at = failed ? plain ?? index : index, current = items[at] ?? item;
  function show(next: number) { const e = engine.current; if (failed) setPlain(next); stopTour(); if (e) { e.zoom = 1; e.tiltGoal = 0; e.spinGoal = Math.round(e.spinGoal / Math.PI / 2) * Math.PI * 2; } go(next); }
  useEffect(() => { if (current.id !== item.id) onShow(current); }, [current.id]);
  return <View style={{ height, borderRadius: T.r(26), overflow: 'hidden', backgroundColor: stage.wall }} onLayout={event => setArea(event.nativeEvent.layout)}>
    <StageBackdrop stage={stage} width={area.width} height={area.height} />
    {failed && <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><GarmentArt item={current} size={height * .72} hanger /></View>}
    {area.width > 0 && !failed && <GLView style={StyleSheet.absoluteFill} onContextCreate={create} />}
    <View {...pan.panHandlers} style={StyleSheet.absoluteFill} accessible accessibilityLabel={`${current.name}, ${current.colorName}, ${current.fit} kesim`} />
    {!failed && <View pointerEvents="box-none" style={{ position: 'absolute', right: 14, top: 14 }}><Arrow icon="sync-outline" label={stands(current) ? 'Etrafından bak' : 'Ön ve arka yüzü çevir'} color={stage.ink} onPress={() => { if (engine.current?.solid(at)) lookAround(); else if (engine.current) { engine.current.spinGoal += Math.PI; wake(); } }} /></View>}
    {items.length > 1 && <View pointerEvents="box-none" style={{ position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', justifyContent: 'space-between' }}><Arrow icon="chevron-back" label="Önceki parça" color={stage.ink} disabled={at <= 0} onPress={() => show(at - 1)} /><Arrow icon="chevron-forward" label="Sonraki parça" color={stage.ink} disabled={at >= items.length - 1} onPress={() => show(at + 1)} /></View>}
  </View>;
}
