import React, { useMemo, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, View } from 'react-native';
import { Garment, Outfit } from './domain';
import { dress, Layer } from './dress';
import { STAGE, T } from './theme';
import { useWorn } from './worn';

export const partsOf = (outfit: Outfit, items: Garment[]) => outfit.itemIds.flatMap(id => items.find(item => item.id === id) ?? []);

/** The order of dressing. */
const TURN: Record<Garment['category'], number> = { Altlar: 0, Elbiseler: 0, 'Üstler': 1, 'Dış giyim': 2, 'Ayakkabılar': 3, 'Çantalar': 4, Aksesuarlar: 4 };
/** One picture of the figure. Its shadow falls on the clothes behind it as on the wall, which sets the layers apart. */
const Cloth = React.memo(function Cloth({ layer, unit, soft }: { layer: Layer; unit: number; soft: boolean }) {
  const { source, tint, window } = layer, box = { width: layer.wide * unit, height: layer.tall * unit }, seen = window ?? layer;
  const inside = { position: 'absolute' as const, left: (layer.left - seen.left) * unit, top: (layer.top - seen.top) * unit, ...box };
  return <View style={{ position: 'absolute', left: seen.left * unit, top: seen.top * unit, width: seen.wide * unit, height: seen.tall * unit, overflow: window ? 'hidden' : 'visible' }}>
    {soft && !window && <Image source={source} accessible={false} blurRadius={Math.max(2, unit * .045)} style={[inside, { left: inside.left + unit * .012, top: inside.top + unit * .035, tintColor: STAGE.shade, opacity: .3 }]} />}
    {tint ? <View style={[inside, { isolation: 'isolate' }]}><Image source={source} accessible={false} style={[StyleSheet.absoluteFill, box, { tintColor: tint }]} /><View style={[StyleSheet.absoluteFill, { mixBlendMode: 'multiply' }]}><Image source={source} accessible={false} style={box} /></View></View>
      : <Image source={source} accessible={false} fadeDuration={0} style={inside} />}
  </View>;
});

/** An outfit as one whole, the way it is worn: jacket open over the top, the top over the trousers, shoes at the hem. */
export function OutfitView({ parts, height, onSelect, label, plain, dressing, right = 0 }: { /** Room kept free on the right, for buttons that lie over it. */ right?: number; /** From 0 to 1 the clothes come one after the other, as somebody puts them on. */ dressing?: Animated.Value; parts: Garment[]; height: number; onSelect?: (item: Garment) => void; label?: string; /** Without its own ground, for a page that already is one. */ plain?: boolean }) {
  const [width, setWidth] = useState(0), { worn, ready } = useWorn(parts), beside = width > height * 1.12;
  const { layers, spots, bounds } = useMemo(() => dress(worn, beside), [beside, ...worn.map(entry => entry.cloth), ...parts]);
  const edge = height * .06, unit = Math.max(0, Math.min((width - right - edge * 2) / bounds.wide, (height - edge * 2) / bounds.tall));
  return <View accessible={!onSelect} accessibilityLabel={onSelect ? undefined : label ?? parts.map(item => item.name).join(', ')} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ height, borderRadius: T.r(Math.min(24, height / 7)), overflow: plain ? 'visible' : 'hidden', backgroundColor: plain ? 'transparent' : STAGE.wall }}>
    {width > 0 && <View pointerEvents="box-none" style={{ position: 'absolute', opacity: ready ? 1 : 0, left: (width - right - bounds.wide * unit) / 2 - bounds.left * unit, top: (height - bounds.tall * unit) / 2 - bounds.top * unit }}>
      {layers.map((layer, index) => {
        const cloth = <Cloth key={layer.key} layer={layer} unit={unit} soft={height > 130} />;
        if (!dressing) return cloth;
        const from = TURN[layer.item.category] * .11, step = { inputRange: [from, from + .45], extrapolate: 'clamp' as const };
        return <Animated.View key={layer.key} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, zIndex: index, opacity: dressing.interpolate({ ...step, outputRange: [0, 1] }), transform: [{ translateY: dressing.interpolate({ ...step, outputRange: [['Ayakkabılar', 'Altlar'].includes(layer.item.category) ? 34 : -34, 0] }) }] }}>{cloth}</Animated.View>;
      })}
      {onSelect && spots.map((spot, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={`${spot.item.name}, parçayı aç`} onPress={() => onSelect(spot.item)} style={{ position: 'absolute', zIndex: layers.length, left: spot.left * unit, top: spot.top * unit, width: spot.wide * unit, height: spot.tall * unit }} />)}
    </View>}
  </View>;
}
