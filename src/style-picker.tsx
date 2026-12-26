import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Garment, STYLES, Style } from './domain';
import { GarmentArt } from './garment-art';
import { COLORS, colorOrder } from './palettes';
import { C, themeFor } from './theme';

// One typical piece per style, from our own product pictures.
const SAMPLES: Record<Style, Pick<Garment, 'category' | 'art'>> = {
  Minimal: { category: 'Üstler', art: 'tisort-beyaz' }, 'Sokak stili': { category: 'Ayakkabılar', art: 'bez-siyah' }, Klasik: { category: 'Dış giyim', art: 'blazer-lacivert' },
  Sportif: { category: 'Ayakkabılar', art: 'sneaker-beyaz' }, Romantik: { category: 'Üstler', art: 'triko-bordo' },
};
const BASIC = { category: 'Üstler', art: 'triko-zeytin' } as const;

// Each choice is a two-tone capsule in its own colors and typeface; the pick redesigns the app at once.
export function StylePicker({ value, color, low, onChange }: { value?: Style; color?: string; /** Shorter samples, where the colours must fit under them. */ low?: boolean; onChange: (style?: Style) => void }) {
  return <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
    {[...STYLES, undefined].map(style => {
      const selected = value === style, theme = themeFor(style, selected ? color : undefined), sample = style ? SAMPLES[style] : BASIC, { stage, type } = theme;
      return <Pressable key={style ?? 'kombiqo'} accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={`${style ?? 'Kombiqo'}. ${theme.note}`} onPress={() => onChange(style)} style={({ pressed }) => ({ flexBasis: '30%', flexGrow: 1, borderRadius: 60, padding: 3, borderWidth: 2, borderColor: selected ? C.ink : 'transparent', opacity: pressed ? .75 : 1 })}>
        <View style={{ height: low ? 146 : 206, borderRadius: 54, overflow: 'hidden', backgroundColor: stage.wall }}>
          <View style={{ height: low ? 78 : 122, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={{ ...SAMPLE_ITEM, ...sample }} size={low ? 66 : 92} /></View>
          <View style={{ flex: 1, backgroundColor: theme.colors.bg, alignItems: 'center', paddingTop: low ? 7 : 11, paddingHorizontal: 6 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.7} style={{ fontFamily: type.display, fontSize: Math.round(16 * type.size), color: theme.colors.ink }}>{style ?? 'Kombiqo'}</Text>
            <View style={{ flexDirection: 'row', gap: 4, marginTop: low ? 5 : 9 }}>{[theme.colors.ink, theme.colors.coral, theme.colors.green].map((color, i) => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />)}</View>
            {selected && <Ionicons name="checkmark-circle" size={18} color={theme.colors.ink} style={{ marginTop: low ? 3 : 6 }} />}
          </View>
        </View>
      </Pressable>;
    })}
  </View>;
}
/** The colour of the app, whatever the style: dark and light sets as round samples, or as one row to swipe that runs off the page by `edge`. */
export function ColorPicker({ value, design, women, edge, onChange }: { value?: string; design?: Style; women: boolean; edge?: number; onChange: (color?: string) => void }) {
  const own = themeFor(design), sets = colorOrder(women).map(id => COLORS[id]);
  const swatch = (stage: { wall: string }, colors: { bg: string; coral: string }, on: boolean) => <View style={{ width: 62, height: 62, borderRadius: 31, borderWidth: 2, borderColor: on ? C.ink : 'transparent', padding: 3 }}><View style={{ flex: 1, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: C.hairlineStrong, backgroundColor: colors.bg, transform: [{ rotate: '-35deg' }] }}><View style={{ height: '50%', backgroundColor: stage.wall }} /><View style={{ position: 'absolute', alignSelf: 'center', top: '50%', marginTop: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.coral }} /></View></View>;
  // A colour chosen earlier may lie further along; the row opens there, once.
  const [from] = useState(() => Math.max(0, sets.findIndex(set => set.id === value)) * 82);
  if (edge !== undefined) return <ScrollView horizontal accessibilityRole="radiogroup" showsHorizontalScrollIndicator={false} contentOffset={{ x: from, y: 0 }} style={{ marginHorizontal: -edge, marginTop: 10 }} contentContainerStyle={{ paddingHorizontal: edge - 8 }}>
    {[{ id: undefined, name: 'Tarzının rengi', stage: own.stage, colors: own.colors }, ...sets].map(({ id, name, stage, colors }) => { const on = value === id; return <Pressable key={id ?? 'own'} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={name} onPress={() => onChange(id)} style={({ pressed }) => ({ width: 82, alignItems: 'center', gap: 5, opacity: pressed ? .7 : 1 })}>
      {swatch(stage, colors, on)}<Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', color: C.ink, fontWeight: on ? '700' : '400' }}>{name}</Text>
    </Pressable>; })}
  </ScrollView>;
  return <View accessibilityRole="radiogroup" style={{ gap: 16, marginTop: 14 }}>
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: !value }} onPress={() => onChange(undefined)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, opacity: pressed ? .7 : 1 })}>{swatch(own.stage, own.colors, !value)}<View style={{ flex: 1 }}><Text style={{ fontSize: 15, color: C.ink, fontWeight: value ? '500' : '700' }}>Tarzının kendi rengi</Text><Text style={{ fontSize: 13, lineHeight: 19, color: C.muted }}>{own.note}</Text></View></Pressable>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>{sets.map(({ id, name, stage, colors }) => { const on = value === id; return <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={name} onPress={() => onChange(id)} style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 6, opacity: pressed ? .7 : 1 })}>
      {swatch(stage, colors, on)}<Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, textAlign: 'center', color: C.ink, fontWeight: on ? '700' : '400' }}>{name}</Text>
    </Pressable>; })}</View>
  </View>;
}
/** Whose clothes the person wears decides which colours are shown first. */
export const forWomen = (gender?: string, collections: string[] = []) => gender === 'Kadın' || collections.includes('Kadın') && !collections.includes('Erkek') && gender !== 'Erkek';
const SAMPLE_ITEM: Garment = { id: 'style-sample', name: '', category: 'Üstler', color: '#FFFFFF', colorName: '', fit: 'Düz', styles: [], occasions: [] };
