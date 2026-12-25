import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Garment, STYLES, Style } from './domain';
import { GarmentArt } from './garment-art';
import { C, themeFor } from './theme';

// One typical piece per style, from our own product pictures.
const SAMPLES: Record<Style, Pick<Garment, 'category' | 'art'>> = {
  Minimal: { category: 'Üstler', art: 'tisort-beyaz' }, 'Sokak stili': { category: 'Ayakkabılar', art: 'bez-siyah' }, Klasik: { category: 'Dış giyim', art: 'blazer-lacivert' },
  Sportif: { category: 'Ayakkabılar', art: 'sneaker-beyaz' }, Romantik: { category: 'Üstler', art: 'triko-bordo' },
};
const BASIC = { category: 'Üstler', art: 'triko-zeytin' } as const;

// Each choice is a two-tone capsule in its own colors and typeface; the pick redesigns the app at once.
export function StylePicker({ value, onChange }: { value?: Style; onChange: (style?: Style) => void }) {
  return <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
    {[...STYLES, undefined].map(style => {
      const theme = themeFor(style), sample = style ? SAMPLES[style] : BASIC, selected = value === style, { stage, type } = theme;
      return <Pressable key={style ?? 'kombiqo'} accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={`${style ?? 'Kombiqo'}. ${theme.note}`} onPress={() => onChange(style)} style={({ pressed }) => ({ flexBasis: '30%', flexGrow: 1, borderRadius: 60, padding: 3, borderWidth: 2, borderColor: selected ? C.ink : 'transparent', opacity: pressed ? .75 : 1 })}>
        <View style={{ height: 206, borderRadius: 54, overflow: 'hidden', backgroundColor: stage.wall }}>
          <View style={{ height: 122, alignItems: 'center', justifyContent: 'center' }}><GarmentArt item={{ ...SAMPLE_ITEM, ...sample }} size={92} /></View>
          <View style={{ flex: 1, backgroundColor: theme.colors.bg, alignItems: 'center', paddingTop: 11, paddingHorizontal: 6 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.75} adjustsFontSizeToFit minimumFontScale={.7} style={{ fontFamily: type.display, fontSize: Math.round(16 * type.size), color: theme.colors.ink }}>{style ?? 'Kombiqo'}</Text>
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 9 }}>{[theme.colors.ink, theme.colors.coral, theme.colors.green].map((color, i) => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />)}</View>
            {selected && <Ionicons name="checkmark-circle" size={18} color={theme.colors.ink} style={{ marginTop: 6 }} />}
          </View>
        </View>
      </Pressable>;
    })}
  </View>;
}
const SAMPLE_ITEM: Garment = { id: 'style-sample', name: '', category: 'Üstler', color: '#FFFFFF', colorName: '', fit: 'Düz', styles: [], occasions: [] };
