import React, { useId } from 'react';
import { Image, View } from 'react-native';
import Svg, { Path, Line, Ellipse, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Garment } from './domain';
import { ProductImage } from './product-image';
import { SMALL } from './small-pictures';
import { starterFor } from './starters';
import { displayed } from './studio';
import { STAGE } from './theme';
function ProductHanger({ category }: { category: Garment['category'] }) {
  if (['Ayakkabılar', 'Çantalar', 'Aksesuarlar'].includes(category)) return null;
  return <><Path d="M75 14 C75 4 88 5 87 13 C87 18 80 18 80 25 L80 29" fill="none" stroke="#AB8B67" strokeWidth="2" />
    {category === 'Altlar' ? <><Path d="M80 27 L80 36 M44 36 L116 36" stroke="#AB8B67" strokeWidth="3" strokeLinecap="round" /><Path d="M47 35 L47 46 L55 46 L55 35 M105 35 L105 46 L113 46 L113 35" fill="#AB8B67" stroke="#8F7354" /></> : <Path d="M80 27 L44 46 Q42 49 47 49 L113 49 Q118 49 115 46 Z" fill="none" stroke="#AB8B67" strokeWidth={category === 'Elbiseler' ? 2 : 3} />}
  </>;
}
// What a piece casts on the wall behind it: its own outline, dark and soft. It keeps pale clothes apart from a pale wall.
export const Cast = ({ source, box }: { source: number; box: { width: number; height: number } }) => <Image source={source} accessible={false} resizeMode="contain" blurRadius={3} style={{ position: 'absolute', left: box.width * .022, top: box.width * .026, ...box, tintColor: STAGE.shade, opacity: .24 }} />;
// A plain image view: the phone scales it once to the size it is shown at, which keeps lists quick and edges clean.
function Starter({ source, cast = source, size, middle, lifted }: { source: number; /** The picture its shadow is made of: a small one is enough. */ cast?: number; size: number; middle: boolean; lifted?: boolean }) {
  const own = Image.resolveAssetSource?.(source), ratio = own?.width && own.height ? own.width / own.height : 0, height = size * 1.2;
  if (!ratio) return <View>{lifted && <Cast source={cast} box={{ width: size, height }} />}<Image source={source} resizeMode="contain" style={{ width: size, height }} /></View>;
  const wide = Math.min(size, height * ratio), box = { width: wide, height: wide / ratio };
  return <View style={{ width: size, height, alignItems: 'center', justifyContent: middle ? 'center' : 'flex-start' }}><View>{lifted && <Cast source={cast} box={box} />}<Image source={source} style={box} /></View></View>;
}
function GarmentArtBase({ item: piece, raw = false, size = 130, hanger = false, tile, lifted }: { item: Garment; /** Shows a photo that is not a finished product picture, where the person is just working on it. */ raw?: boolean; size?: number; hanger?: boolean; tile?: string; /** Hangs in front of a wall: it casts a soft shadow. */ lifted?: boolean }) {
  const item = raw ? piece : displayed(piece), gradientId = `fabric-${useId().replace(/:/g, '')}`;
  if (item.image) return <View accessible accessibilityLabel={item.name} style={{ width: size, height: size * 1.2, backgroundColor: item.backdrop === 'Taş' ? '#E0DFDB' : item.backdrop === 'Krem' ? '#F2EDE3' : tile, borderRadius: 16 }}>
    <View style={{ alignItems: 'center' }}><ProductImage image={item.category === 'Ayakkabılar' && !item.studio && item.preferredAngle === 'second' && item.secondImage ? item.secondImage : item.image} strokes={item.preferredAngle === 'second' ? [] : item.brush} width={size} height={size * 1.2} /></View>
  </View>;
  const starter = starterFor(item);
  if (starter !== undefined) return <View accessible accessibilityLabel={item.name} style={{ backgroundColor: tile, borderRadius: 16 }}><Starter cast={item.art ? SMALL[item.art] : undefined} source={size <= 110 && item.art && SMALL[item.art] || starter} size={size} middle={['Ayakkabılar', 'Çantalar', 'Aksesuarlar'].includes(item.category)} lifted={lifted} /></View>;
  return <View accessible accessibilityLabel={item.name} style={{ backgroundColor: tile, borderRadius: 16 }}><Svg width={size} height={size * 1.2} viewBox="0 0 160 192">
    <Defs><LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={item.color} /><Stop offset="1" stopColor={item.color} stopOpacity="0.78" /></LinearGradient></Defs>
    <Ellipse cx="80" cy="181" rx="42" ry="4" fill="#30251C" opacity="0.06" />
    {hanger && <ProductHanger category={item.category} />}
    {item.category === 'Üstler' && <><Path d="M56 40 L35 49 L10 80 L32 98 L45 80 L44 169 Q80 175 116 169 L115 80 L128 98 L150 80 L125 49 L104 40 Q80 55 56 40Z" fill={`url(#${gradientId})`} stroke="#403A32" strokeOpacity="0.14" /><Path d="M58 42 Q80 67 102 42 M48 163 Q80 167 112 163 M45 81 L49 113 M115 81 L111 111" stroke="#403A32" strokeOpacity="0.18" fill="none" strokeWidth="2" />{item.name.includes('Çizgili') && Array.from({length:9},(_,i)=><Line key={i} x1={49+i*8} y1={57} x2={48+i*8} y2={163} stroke="#FAF8F2" strokeWidth="2" opacity="0.7" />)}</>}
    {item.category === 'Altlar' && item.subtype !== 'Etek' && <><Path d="M48 47 L112 47 L121 174 L88 174 L79 97 L72 174 L39 174 Z" fill={`url(#${gradientId})`} stroke="#403A32" strokeOpacity="0.2" /><Path d="M48 55 L113 55 M80 56 L80 91 M53 61 Q54 79 44 85 M107 61 Q106 78 116 85 M61 69 L54 167 M98 68 L105 167" stroke="#403A32" strokeOpacity="0.23" strokeWidth="1.5" fill="none" /></>}
    {item.category === 'Altlar' && item.subtype === 'Etek' && <Path d="M51 47 L109 47 L134 173 Q80 181 26 173 Z" fill={item.color} stroke="#403A3230" />}
    {item.category === 'Çantalar' && <><Path d="M56 80 C56 30 104 30 104 80" fill="none" stroke={item.color} strokeWidth="8" /><Path d="M35 78 L125 78 L133 160 Q80 175 27 160 Z" fill={item.color} stroke="#403A3240" /></>}
    {item.category === 'Aksesuarlar' && <><Path d="M45 55 Q80 190 115 55" fill="none" stroke={item.color} strokeWidth="8" /><Ellipse cx="80" cy="128" rx="12" ry="16" fill={item.color} /></>}
    {item.category === 'Dış giyim'  && <><Path d="M58 39 L36 50 L18 151 L38 158 L48 87 L45 174 L116 174 L112 87 L126 158 L145 151 L126 50 L103 39 L81 58Z" fill={`url(#${gradientId})`} stroke="#403A32" strokeOpacity="0.2" /><Path d="M58 39 L68 71 L59 78 L81 116 L103 78 L94 71 L103 39 M81 116 L81 171 M51 136 L68 136 M92 136 L110 136" stroke="#403A32" strokeOpacity="0.27" strokeWidth="2" fill="none" /></>}
    {item.category === 'Elbiseler' && <><Path d="M58 40 L45 53 L54 85 L29 174 Q80 185 131 174 L106 85 L115 53 L102 40 Q80 58 58 40Z" fill={`url(#${gradientId})`} stroke="#403A32" strokeOpacity="0.2" /><Path d="M54 85 L106 85 M67 95 L53 165 M93 95 L108 165" stroke="#403A32" strokeOpacity="0.18" fill="none" /></>}
    {item.category === 'Ayakkabılar' && <><Path d="M37 96 L57 105 L77 92 L93 118 L129 132 Q149 137 144 153 L24 153 Q19 140 27 125Z" fill={`url(#${gradientId})`} stroke="#403A32" strokeOpacity="0.25" strokeWidth="2" /><Path d="M24 153 L144 153 L143 161 L25 161 Z" fill="#EAE5DA" stroke="#403A32" strokeOpacity="0.15" /><Path d="M81 113 L96 115 M86 120 L104 122 M92 127 L111 129 M33 132 Q50 148 72 141" stroke="#403A32" strokeOpacity="0.25" strokeWidth="2" fill="none" /></>}
  </Svg></View>;
}

// Wardrobe rails render hundreds of these; memo keeps unrelated cards from re-rendering.
export const GarmentArt = React.memo(GarmentArtBase);
