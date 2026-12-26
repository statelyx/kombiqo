import React from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { mix } from './palettes';

/** The rail of the wardrobe in still pictures: a polished bar that looks the same as the drawn one. */
export const Rail = React.memo(function Rail({ width, color, thick = 6 }: { width: number; color: string; thick?: number }) {
  return <Svg width={width} height={thick * 2.6}>
    <Defs>
      <LinearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={mix(color, '#000000', .4)} /><Stop offset=".2" stopColor={mix(color, '#FFFFFF', .3)} /><Stop offset=".29" stopColor={mix(color, '#FFFFFF', .85)} /><Stop offset=".4" stopColor={color} /><Stop offset=".68" stopColor={mix(color, '#000000', .5)} /><Stop offset=".88" stopColor={mix(color, '#000000', .26)} /><Stop offset="1" stopColor={mix(color, '#000000', .5)} /></LinearGradient>
      <LinearGradient id="cast" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity={.2} /><Stop offset="1" stopColor="#000000" stopOpacity={0} /></LinearGradient>
    </Defs>
    <Rect y={thick} width={width} height={thick * 1.6} fill="url(#cast)" /><Rect width={width} height={thick} fill="url(#bar)" />
  </Svg>;
});
