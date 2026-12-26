import React, { useId } from 'react';
import { Image, View } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { mix } from './palettes';
import { STAGE, T } from './theme';

type Props = { width: number; height: number; cloth: string; skin?: string; hair?: string; covered?: boolean; bald?: boolean; eyes?: string; /** The person's own photo takes the place of the drawing. */ photo?: string; label: string };
// Light and shade that fall over any cloth; the colour itself is never changed, and neither is the face.
const FOLDS = ['M38 196 Q62 214 74 262', 'M62 188 Q86 216 92 262', 'M162 196 Q138 214 126 262', 'M138 188 Q114 216 108 262'];

/** A face with a cloth under it, the way a colour adviser holds one up. */
export function Likeness({ width, height, cloth, skin = '#D9A77F', hair, covered = false, bald = false, eyes, photo, label }: Props) {
  const id = `likeness-${useId().replace(/:/g, '')}`, shadow = mix(skin, '#5A2A1A', .22), light = mix(cloth, '#FFFFFF', .16), deep = mix(cloth, '#000000', .2), strand = hair || '#8D8378';
  const drape = photo ? 'M0 178 Q100 276 200 178 L200 262 L0 262 Z' : 'M8 262 Q10 204 50 190 Q72 182 78 174 Q100 206 122 174 Q128 182 150 190 Q190 204 192 262 Z';
  return <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width, height, borderRadius: T.r(24), overflow: 'hidden', backgroundColor: STAGE.wall }}>
    {!!photo && <Image source={{ uri: photo }} resizeMode="cover" style={{ position: 'absolute', width, height }} />}
    <Svg width={width} height={height} style={{ position: 'absolute' }} viewBox={photo ? '0 0 200 262' : '0 6 200 250'} preserveAspectRatio={`xMidYMax ${!photo && width > height * .8 ? 'meet' : 'slice'}`}>
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={light} /><Stop offset=".5" stopColor={cloth} /><Stop offset="1" stopColor={deep} /></LinearGradient><ClipPath id={`${id}-cut`}><Path d={drape} /></ClipPath></Defs>
      {!photo && <>
        {covered ? <Path d="M100 26 C56 26 44 66 47 106 C49 140 44 168 30 196 L170 196 C156 168 151 140 153 106 C156 66 144 26 100 26 Z" fill={`url(#${id})`} />
          : !bald && <Path d="M100 36 C66 34 52 58 54 92 C54 108 58 120 62 126 L138 126 C142 120 146 108 146 92 C148 58 134 34 100 36 Z" fill={strand} />}
        {!covered && <><Ellipse cx="61" cy="107" rx="6" ry="11" fill={shadow} /><Ellipse cx="139" cy="107" rx="6" ry="11" fill={shadow} /></>}
        <Path d="M83 138 L83 164 Q80 174 68 182 L100 214 L132 182 Q120 174 117 164 L117 138 Z" fill={shadow} />
        <Path d="M100 54 C76 54 63 74 63 100 C63 130 82 156 100 156 C118 156 137 130 137 100 C137 74 124 54 100 54 Z" fill={skin} />
        {covered ? <Path d="M100 40 C70 40 58 70 60 104 C62 136 82 160 100 160 C118 160 138 136 140 104 C142 70 130 40 100 40 Z M100 60 C80 60 68 78 68 102 C68 130 84 151 100 151 C116 151 132 130 132 102 C132 78 120 60 100 60 Z" fillRule="evenodd" fill={cloth} />
          : !bald && <Path d="M62 100 C60 62 78 46 104 46 C128 46 142 66 138 100 C134 84 126 74 116 70 C98 80 76 78 68 84 C64 88 63 94 62 100 Z" fill={strand} />}
        <G>{[82, 118].map(x => <G key={x}><Path d={`M${x - 9} 90 Q${x} 84 ${x + 9} 90`} stroke={covered || bald || !hair ? '#5B463A' : mix(strand, '#2A1B14', .35)} strokeWidth="2.6" strokeLinecap="round" fill="none" /><Path d={`M${x - 9} 103 Q${x} 94.5 ${x + 9} 103 Q${x} 110 ${x - 9} 103 Z`} fill="#FBF7F2" /><Ellipse cx={x} cy="102.2" rx="4.7" ry="4.9" fill={eyes ?? '#8F877F'} /><Ellipse cx={x} cy="102.2" rx="1.9" ry="1.9" fill="#120D0B" /><Ellipse cx={x + 1.6} cy="100.6" rx="1" ry="1" fill="#FFFFFF" /></G>)}</G>
        <Path d="M99 106 Q96 118 98 121 Q101 123 104 121" stroke={shadow} strokeWidth="2" strokeLinecap="round" fill="none" />
        <Path d="M89 134 Q100 141 111 134" stroke={mix(skin, '#8E2F2C', .5)} strokeWidth="3" strokeLinecap="round" fill="none" />
      </>}
      <Path d={drape} fill={`url(#${id})`} />
      <G clipPath={`url(#${id}-cut)`}>{FOLDS.map((fold, i) => <Path key={fold} d={fold} stroke={i % 2 ? light : deep} strokeWidth={i % 2 ? 5 : 7} strokeOpacity=".38" strokeLinecap="round" fill="none" />)}</G>
    </Svg>
  </View>;
}
