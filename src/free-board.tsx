import React, { useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { Garment, Outfit } from './domain';
import { GarmentArt } from './garment-art';
import { Chip, f } from './feature-ui';
import { exportBoard } from './board-export';
import { Big, RoundButton } from './page-ui';
import { STAGE, T } from './theme';

type Pose = { x: number; y: number; scale: number; angle: number };
const RATIO = 1.3, SIZE = .34;
const bound = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
/** Where a piece lies before anyone moves it: tops left, trousers right, shoes and bags below. */
function laid(item: Garment, parts: Garment[]): Pose {
  const outer = parts.some(part => part.category === 'Dış giyim'), pose = (x: number, y: number, scale = 1.35): Pose => ({ x, y, scale, angle: 0 });
  if (item.category === 'Dış giyim') return pose(.09, .09);
  // A shirt worn under a knit lies half behind it.
  if (item.category === 'Üstler' && parts.find(part => part.category === 'Üstler') !== item) return outer ? pose(.36, .2, 1.05) : pose(.3, .3, 1.15);
  if (item.category === 'Üstler') return outer ? pose(.56, .07, 1.15) : pose(.09, .09);
  if (item.category === 'Elbiseler') return outer ? pose(.56, .09) : pose(.09, .12, 1.4);
  if (item.category === 'Altlar') return outer ? pose(.56, .48, 1.3) : pose(.54, .13, 1.4);
  if (item.category === 'Ayakkabılar') return pose(.1, .6, 1.2);
  return pose(outer ? .32 : .5, .66, item.category === 'Çantalar' ? 1 : .8);
}
const safe = (pose: Pose): Pose => ({ x: bound(pose.x, 0, .6), y: bound(pose.y, 0, .68), scale: bound(pose.scale, .6, 1.4), angle: bound(pose.angle, -45, 45) });
const poseOf = (item: Garment, parts: Garment[], outfit: Outfit) => { const own = outfit.layout?.[item.id]; return safe(own && Object.values(own).every(Number.isFinite) ? own : laid(item, parts)); };

function Piece({ item, pose, width, on, onMove, onSelect }: { item: Garment; pose: Pose; width: number; on: boolean; onMove: (p: Pose) => void; onSelect: () => void }) {
  const current = useRef({ pose, onMove, onSelect }); current.current = { pose, onMove, onSelect };
  const start = useRef(pose);
  const pan = React.useMemo(() => PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderGrant: () => { start.current = current.current.pose; current.current.onSelect(); }, onPanResponderMove: (_, g) => { if (Math.abs(g.dx) + Math.abs(g.dy) > 3) current.current.onMove(safe({ ...start.current, x: start.current.x + g.dx / width, y: start.current.y + g.dy / (width * RATIO) })); }, onPanResponderTerminationRequest: () => false }), [width]);
  return <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${item.name}, düzenlemek için seç`} onAccessibilityTap={onSelect} style={{ position: 'absolute', left: pose.x * width, top: pose.y * width * RATIO, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: on ? STAGE.ink : 'transparent', transform: [{ rotate: `${pose.angle}deg` }, { scale: pose.scale }] }}><GarmentArt item={{ ...item, backdrop: item.cutout ? 'Şeffaf' : item.backdrop }} size={width * SIZE} /></View>;
}

/** The outfit as a picture the person arranges by hand and can share. */
export function FreeBoard({ parts, outfit, selected, onChange, onSelect }: { parts: Garment[]; outfit: Outfit; selected?: string; onChange: (outfit: Outfit) => void; onSelect: (id?: string) => void }) {
  const [width, setWidth] = useState(300), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  const capture = useRef<View>(null), piece = parts.find(part => part.id === selected);
  const put = (id: string, pose: Pose) => onChange({ ...outfit, layout: { ...outfit.layout, [id]: safe(pose) } });
  const adjust = (delta: Partial<Pose>) => { if (!piece) return; const pose = poseOf(piece, parts, outfit); put(piece.id, { x: pose.x + (delta.x ?? 0), y: pose.y + (delta.y ?? 0), scale: pose.scale + (delta.scale ?? 0), angle: pose.angle + (delta.angle ?? 0) }); };
  const arrange = (angle: number) => onChange({ ...outfit, layout: angle ? Object.fromEntries(parts.map((item, i) => [item.id, { ...laid(item, parts), angle: (i % 2 ? 1 : -1) * angle }])) : undefined });
  async function share() {
    // The dashed frame of the selected piece must not end up in the picture.
    onSelect(undefined); setBusy(true); setNotice('');
    await new Promise(resolve => setTimeout(resolve, 80));
    try { await exportBoard(capture); } catch { setNotice('Görsel oluşturulamadı. Tekrar deneyebilirsin.'); } finally { setBusy(false); }
  }
  return <View style={{ gap: 12 }}>
    <View ref={capture} collapsable={false} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ width: '100%', aspectRatio: 1 / RATIO, backgroundColor: STAGE.wall, overflow: 'hidden', borderRadius: T.r(24) }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '24%', backgroundColor: STAGE.floor }} />
      {parts.map(item => <Piece key={item.id} item={item} width={width} on={item.id === selected} pose={poseOf(item, parts, outfit)} onSelect={() => onSelect(item.id)} onMove={pose => put(item.id, pose)} />)}
      <Text style={{ position: 'absolute', bottom: 12, right: 16, color: STAGE.ink, opacity: .6, fontSize: 13 }}>kombiqo.</Text>
    </View>
    {piece ? <><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <RoundButton icon="remove" label="Küçült" onPress={() => adjust({ scale: -.1 })} /><RoundButton icon="add" label="Büyüt" onPress={() => adjust({ scale: .1 })} />
      <RoundButton icon="arrow-undo-outline" label="Sola döndür" onPress={() => adjust({ angle: -5 })} /><RoundButton icon="arrow-redo-outline" label="Sağa döndür" onPress={() => adjust({ angle: 5 })} />
    </View><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <RoundButton icon="arrow-back" label="Sola taşı" onPress={() => adjust({ x: -.03 })} /><RoundButton icon="arrow-forward" label="Sağa taşı" onPress={() => adjust({ x: .03 })} />
      <RoundButton icon="arrow-up" label="Yukarı taşı" onPress={() => adjust({ y: -.03 })} /><RoundButton icon="arrow-down" label="Aşağı taşı" onPress={() => adjust({ y: .03 })} />
    </View><Text style={f.muted}>{piece.name} seçili. Parmağınla da taşıyabilirsin.</Text></>
      : <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Düz" onPress={() => arrange(0)} /><Chip label="Dergi" onPress={() => arrange(5)} /><Chip label="Çapraz" onPress={() => arrange(14)} /></View>}
    <Big secondary disabled={busy} icon="share-outline" label={busy ? 'Görsel hazırlanıyor…' : 'Görsel olarak paylaş'} onPress={() => void share()} />
    {notice ? <Text style={f.muted} accessibilityLiveRegion="polite">{notice}</Text> : null}
  </View>;
}
